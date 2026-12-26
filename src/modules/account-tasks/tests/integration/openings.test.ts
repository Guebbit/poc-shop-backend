/**
 * @module
 * The account to-dos, driven the way production drives them: the real modules registered, the
 * account's event emitted (with the `eventId` the outbox stamps), the to-do read back through the
 * tasks factories. A failed export opens one to-do per person, a later ready export closes it.
 */

import { Types } from 'mongoose';
import { setupTestDb } from '@tests/setup-test-db';
import { setEnvironment } from '@tests/environment';
import { enqueueEmail } from '@infrastructure/adapters/mailer';
import { emitDomainEvent, resetDomainEvents } from '@kernel/events';
import { registerModules } from '@kernel/registry';
import { settleOutboxNudges } from '@kernel/outbox';
import { findAllTasks } from '@modules/tasks/tests/factories';
import { TaskKind, TaskResolution, TaskStatus, TaskReason } from '@types';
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

/** Stands in for the mail queue. */
const mockEnqueueEmail = enqueueEmail as jest.MockedFunction<typeof enqueueEmail>;

setupTestDb();

/** An account that exists as an id: the system reads it back as an ObjectId. */
const USER = new Types.ObjectId().toString();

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

/** `account.export_failed` for one person, with a fresh export id. */
const exportFails = (userId = USER) =>
    emitDomainEvent(
        'account.export_failed',
        { userId, exportId: new Types.ObjectId().toString() },
        { eventId: nextEventId() }
    );

/** `account.export_ready` for one person. */
const exportIsReady = (userId = USER) =>
    emitDomainEvent('account.export_ready', { userId, exportId: new Types.ObjectId().toString() });

/** Every task in storage. */
const allTasks = findAllTasks;

/** The one task in storage. */
const onlyTask = () =>
    allTasks().then((tasks) => {
        expect(tasks).toHaveLength(1);
        return tasks[0];
    });

describe('account.export_failed', () => {
    it('opens one export_failed review for the staff who erase accounts', async () => {
        await exportFails();

        const task = await onlyTask();
        expect(task).toMatchObject({
            kind: TaskKind.review,
            routeSet: 'UserErasure',
            status: TaskStatus.new,
            source: 'system'
        });
        expect(task.review?.reason).toBe(TaskReason.export_failed);
        expect(task.dueAt).toBeInstanceOf(Date);
    });

    it('stamps the screen that does the work, and links the to-do to the person', async () => {
        await exportFails();

        const task = await onlyTask();
        expect(task.work).toBe(`users/${USER}`);
        expect(task.links).toMatchObject([{ type: 'user', id: USER }]);
    });

    it('touches the open to-do on a second failure of the same person: one per person', async () => {
        await exportFails();
        await exportFails();
        await settleOutboxNudges();

        const task = await onlyTask();
        expect(task.seenCount).toBe(2);
    });

    it('opens a to-do of its own for another person', async () => {
        await exportFails();
        await exportFails(new Types.ObjectId().toString());

        expect(await allTasks()).toHaveLength(2);
    });
});

describe('account.export_ready', () => {
    it('opens nothing: only a failure is a situation', async () => {
        await exportIsReady();

        expect(await allTasks()).toHaveLength(0);
    });

    it('closes the open to-do of that person as cleared', async () => {
        await exportFails();
        await exportIsReady();

        const task = await onlyTask();
        expect(task.status).toBe(TaskStatus.resolved);
        expect(task.resolution).toBe(TaskResolution.cleared);
    });

    it("leaves another person's to-do open", async () => {
        await exportFails();
        await exportIsReady(new Types.ObjectId().toString());

        const task = await onlyTask();
        expect(task.status).toBe(TaskStatus.new);
    });
});
