/**
 * @module
 * The engine that opens and closes system tasks, driven through its own doors
 * (`openSystemTask`, `clearSystemTasks`) with the `eventId` the outbox stamps, the task read back
 * from storage. Pins the dedup (a repeat touches, a redelivery is a no-op, two racing events open
 * one task), the replacing of an out-of-date task, and that staff closing first wins. The
 * situations a module opens are tested beside that module.
 */

import { Types } from 'mongoose';
import { setupTestDb } from '@tests/setup-test-db';
import { setEnvironment } from '@tests/environment';
import { enqueueEmail } from '@infrastructure/adapters/mailer';
import { onDomainEvent, resetDomainEvents } from '@kernel/events';
import { registerModules } from '@kernel/registry';
import { taskModel } from '@modules/tasks/model';
import { taskRepository } from '@modules/tasks/repository';
import { taskService } from '@modules/tasks/services';
import { callerContextAs } from '@tests/callers';
import { observePort } from '@tests/ports';
import { DAY_MS } from '@domain-primitives/time';
import * as auditPort from '@infrastructure/observability/audit';
import { tasksAuditActions } from '../../audit';
import { clearSystemTasks, openSystemTask } from '../../services/system';
import type { SystemOpening } from '../../domain';
import { outboxEventModel, relayOutbox, settleOutboxNudges } from '@kernel/outbox';
import { TASK_OPENED } from '../../events';
import {
    RefundFailureReason,
    TaskKind,
    TaskLinkType,
    TaskReason,
    TaskResolution,
    TaskStatus
} from '@types';
import { enabledModules } from '../../../../modules';

/* The audit port is replaced, not spied on — see `tests/support/ports.ts`. */
jest.mock('@infrastructure/observability/audit', () =>
    jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()
);

// The queue, not the mail: opening a task tells the staff who work it.
jest.mock('@infrastructure/adapters/mailer', () => ({
    __esModule: true,
    enqueueEmail: jest.fn()
}));

/** Stands in for the mail queue; the cases assert which mail was enqueued. */
const mockEnqueueEmail = enqueueEmail as jest.MockedFunction<typeof enqueueEmail>;

setupTestDb();

/** An account that exists as an id: the system reads it back as an ObjectId. */
const USER = new Types.ObjectId().toString();

/** A sample opening of the reason `tasks` owns, about the account `USER`. */
const opening = (): SystemOpening => ({
    kind: TaskKind.review,
    review: { reason: TaskReason.export_failed },
    routeSet: 'UserErasure',
    links: [{ type: TaskLinkType.user, id: USER }],
    subjectId: USER,
    dueAt: new Date(Date.now() + DAY_MS)
});

/** Closes the sample's situation, as the module that owns its ending does. */
const close = () => clearSystemTasks([TaskReason.export_failed], opening().links[0]);

/** The two records a figures-carrying sample names, the one it is opened for first. */
const REFUND_LINK = { type: TaskLinkType.refund, id: 'r1' };

/** The order that refund pays back. */
const ORDER_LINK = { type: TaskLinkType.order, id: 'o1' };

/** A review that carries figures and two links, for the cases about replacing and closing. */
const refused = (failureReason: RefundFailureReason): SystemOpening => ({
    ...opening(),
    review: { reason: TaskReason.refund_refused, params: { failureReason } },
    links: [REFUND_LINK, ORDER_LINK]
});

/** Counter behind the outbox row ids the cases hand out. */
let eventCounter = 0;

/** A fresh outbox row id, as the relay would stamp one. */
const nextEventId = () => `event-${String(++eventCounter)}`;

beforeEach(() => {
    mockEnqueueEmail.mockReset();
    mockEnqueueEmail.mockResolvedValue(undefined);
    setEnvironment({ NODE_SUPPORT_EMAIL: 'desk@example.com' });
    resetDomainEvents();
    registerModules(enabledModules);
});

afterEach(() => resetDomainEvents());

/** A refusal the provider gave a closed code for. */
const declined = () => refused(RefundFailureReason.declined);

/** The same refusal with other figures. */
const unknown = () => refused(RefundFailureReason.unknown);

/** Every task in storage, oldest first. */
const allTasks = () => taskModel.find().sort({ createdAt: 1 }).exec();

/** The one task in storage. */
const onlyTask = () =>
    allTasks().then((tasks) => {
        expect(tasks).toHaveLength(1);
        return tasks[0];
    });

/** The one task's remembered event ids. */
const eventIdsOnly = () => onlyTask().then(({ eventIds }) => eventIds);

/** Collects the tasks announced as opened. */
const watchOpened = () => {
    const opened = jest.fn();
    onDomainEvent(TASK_OPENED, opened);
    return opened;
};

describe('what opens a task', () => {
    it('stores a review with its reason, figures, links, set, key and due date, and no text', async () => {
        const { dueAt } = opening();

        await openSystemTask(
            { ...refused(RefundFailureReason.declined), dueAt },
            { eventId: nextEventId() }
        );

        const task = await onlyTask();
        expect(task.kind).toBe(TaskKind.review);
        expect(task.toJSON()).toMatchObject({
            review: { reason: 'refund_refused', params: { failureReason: 'declined' } },
            links: [REFUND_LINK, ORDER_LINK]
        });
        expect(task.subject).toBeUndefined();
        expect(task.message).toBeUndefined();
        expect(task.routeSet).toBe('UserErasure');
        expect(task.status).toBe(TaskStatus.new);
        expect(task.source).toBe('system');
        expect(task.openKey).toBe('review:refund_refused:order:o1|refund:r1');
        expect(task.dueAt).toEqual(dueAt);
    });
});

describe('what closes a task', () => {
    it('resolves it as cleared and frees the dedup key', async () => {
        await openSystemTask(opening(), { eventId: nextEventId() });
        await close();

        const task = await onlyTask();
        expect(task.status).toBe(TaskStatus.resolved);
        expect(task.resolution).toBe(TaskResolution.cleared);
        expect(task.closedAt).toBeInstanceOf(Date);
        expect(task.openKey).toBeUndefined();
    });

    it('closes by reason and any one link, and leaves another reason on that link open', async () => {
        await openSystemTask(refused(RefundFailureReason.declined), { eventId: nextEventId() });
        await openSystemTask(
            {
                ...opening(),
                review: { reason: TaskReason.paid_without_hold },
                links: [ORDER_LINK]
            },
            { eventId: nextEventId() }
        );

        await clearSystemTasks([TaskReason.refund_refused], ORDER_LINK);

        const tasks = await allTasks();
        expect(tasks.map((task) => [task.review?.reason, task.status])).toEqual([
            ['refund_refused', TaskStatus.resolved],
            ['paid_without_hold', TaskStatus.new]
        ]);
    });

    it('stores the outcome the closing module names', async () => {
        await openSystemTask(opening(), { eventId: nextEventId() });

        await clearSystemTasks([TaskReason.export_failed], opening().links[0], {
            code: 'proof_sent'
        });

        const task = await onlyTask();
        expect(task.toJSON()).toMatchObject({ outcome: { code: 'proof_sent' } });
    });

    it('is a no-op on a task staff already closed, and keeps their notes', async () => {
        await openSystemTask(opening(), { eventId: nextEventId() });
        const { _id } = await onlyTask();
        await taskRepository.appendNote(String(_id), { body: 'looked into it', at: new Date() });
        await taskModel.updateOne(
            { _id },
            {
                $set: {
                    status: TaskStatus.resolved,
                    resolution: TaskResolution.staff,
                    closedAt: new Date()
                },
                $unset: { openKey: 1 }
            }
        );

        await close();

        const task = await onlyTask();
        expect(task.resolution).toBe(TaskResolution.staff);
        expect(task.notes).toHaveLength(1);
    });
});

describe('dedup', () => {
    it('touches the open task on a repeat of the situation, and announces nothing twice', async () => {
        const opened = watchOpened();

        await openSystemTask(opening(), { eventId: nextEventId() });
        await openSystemTask(opening(), { eventId: nextEventId() });

        await settleOutboxNudges();

        const task = await onlyTask();
        expect(task.seenCount).toBe(2);
        expect(opened).toHaveBeenCalledTimes(1);
    });

    it('delivers a notice whose handler failed once on the next relay pass', async () => {
        let attempts = 0;
        onDomainEvent(TASK_OPENED, () => {
            attempts += 1;
            if (attempts === 1) throw new Error('listener down');
        });

        await openSystemTask(opening(), { eventId: nextEventId() });
        await settleOutboxNudges();

        // The first pass failed: the row waits, with its backoff, instead of being lost.
        await expect(
            outboxEventModel.countDocuments({ name: 'task.opened', status: 'pending' })
        ).resolves.toBe(1);
        await outboxEventModel.updateMany(
            { name: 'task.opened' },
            { $set: { nextAttemptAt: new Date(0) } }
        );

        await relayOutbox();

        expect(attempts).toBe(2);
        await expect(
            outboxEventModel.countDocuments({ name: 'task.opened', status: 'published' })
        ).resolves.toBe(1);
    });

    it('ignores a redelivery of the same event, even after the task closed', async () => {
        const eventId = nextEventId();
        await openSystemTask(opening(), { eventId });
        await close();

        await openSystemTask(opening(), { eventId });

        const tasks = await allTasks();
        expect(tasks).toHaveLength(1);
        expect(tasks[0].status).toBe(TaskStatus.resolved);
    });

    it('opens a new task when the same situation returns after it closed', async () => {
        await openSystemTask(opening(), { eventId: nextEventId() });
        await close();
        await openSystemTask(opening(), { eventId: nextEventId() });

        const tasks = await allTasks();
        expect(tasks.map(({ status }) => status)).toEqual([TaskStatus.resolved, TaskStatus.new]);
    });

    it('opens one task when two events race', async () => {
        await Promise.all([
            openSystemTask(opening(), { eventId: nextEventId() }),
            openSystemTask(opening(), { eventId: nextEventId() })
        ]);

        const task = await onlyTask();
        expect(task.seenCount).toBe(2);
    });

    it('remembers only the last events, so a task does not grow without bound', async () => {
        for (let index = 0; index < 25; index++)
            await openSystemTask(opening(), { eventId: nextEventId() });

        expect(await eventIdsOnly()).toHaveLength(20);
    });
});

describe('replacing the open task of a situation', () => {
    const replace = { replaceOpen: true } as const;

    it('closes the open task as replaced, and opens the new one with nobody on it', async () => {
        await openSystemTask(declined(), { eventId: nextEventId() });
        const { _id } = await onlyTask();
        await taskRepository.assign(String(_id), USER);
        const auditSpy = observePort(auditPort.emitAuditEvent);

        await openSystemTask(unknown(), { eventId: nextEventId() }, replace);
        expect(auditSpy.mock.calls.map(([entry]) => entry.action).toSorted()).toEqual(
            [tasksAuditActions.SYSTEM_TASK_CLEARED, tasksAuditActions.SYSTEM_TASK_OPENED].toSorted()
        );

        const [old, fresh] = await allTasks();
        expect(old.toJSON()).toMatchObject({
            status: TaskStatus.resolved,
            resolution: TaskResolution.cleared,
            outcome: { code: 'replaced' }
        });
        expect(old.openKey).toBeUndefined();
        expect(fresh.status).toBe(TaskStatus.new);
        expect(fresh.assigneeId).toBeUndefined();
        expect(fresh.toJSON()).toMatchObject({
            review: { params: { failureReason: 'unknown' } }
        });
    });

    it('answers 409 TASK_SUPERSEDED to a reopen of the replaced review', async () => {
        await openSystemTask(declined(), { eventId: nextEventId() });
        await openSystemTask(unknown(), { eventId: nextEventId() }, replace);
        const [old, fresh] = await allTasks();

        const result = await taskService.reopen(String(old._id), callerContextAs('admin'));

        expect(result).toMatchObject({
            success: false,
            status: 409,
            errors: [{ code: 'TASK_SUPERSEDED', details: { taskId: String(fresh._id) } }]
        });
    });

    it('without the option, only touches the open task: nothing is replaced', async () => {
        await openSystemTask(declined(), { eventId: nextEventId() });

        await openSystemTask(unknown(), { eventId: nextEventId() });

        const task = await onlyTask();
        expect(task.seenCount).toBe(2);
    });

    it('opens a task when nothing is open to replace', async () => {
        await openSystemTask(declined(), { eventId: nextEventId() }, replace);

        const task = await onlyTask();
        expect(task.status).toBe(TaskStatus.new);
    });

    it('touches the open task, same id, when the new figures are the same', async () => {
        await openSystemTask(declined(), { eventId: nextEventId() });
        const [original] = await allTasks();

        await openSystemTask(declined(), { eventId: nextEventId() }, replace);

        const task = await onlyTask();
        expect(String(task._id)).toBe(String(original._id));
        expect(task).toMatchObject({ status: TaskStatus.new, seenCount: 2 });
    });

    it('leaves the replacement open when its own event is delivered again', async () => {
        const first = { eventId: nextEventId() };
        const second = { eventId: nextEventId() };
        await openSystemTask(declined(), first);
        await openSystemTask(unknown(), second, replace);

        await openSystemTask(unknown(), second, replace);
        await openSystemTask(declined(), first);

        const tasks = await allTasks();
        expect(tasks.map((task) => task.status)).toEqual([TaskStatus.resolved, TaskStatus.new]);
    });
});
