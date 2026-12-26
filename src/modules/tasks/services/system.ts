/**
 * @module
 * Reviews the system opens and closes, whoever owns the situation. A producer's event opens (or
 * touches) one review per situation; the event that ends the situation closes it as `cleared`. Both
 * halves are idempotent: a redelivered event (same `eventId`) changes nothing, two racing events
 * open one task (the unique `openKey`), and a clearing event on a task staff already closed is a
 * no-op.
 *
 * @see docs/modules/tasks.md#system-tasks
 */

import { isDeepStrictEqual } from 'node:util';
import type { TaskLink, TaskOutcome, TaskReason, TaskReview } from '@types';
import { recordAudit } from '@infrastructure/observability/audit';
import { isDuplicateKey } from '@infrastructure/persistence/mongo-errors';
import type { ClientSession } from 'mongoose';
import { announceInTransaction } from '@kernel/outbox';
import type { DomainEventMeta } from '@kernel/events';
import { systemCallerContext } from '@kernel/permissions';
import { tasksAuditActions } from '../audit';
import { clear, openKeyOf, type SystemOpening } from '../domain';
import { TASK_OPENED, taskFactOf } from '../events';
import type { TaskDocument } from '../model';
import { taskRepository } from '../repository';

/** What `openSystemTask` can be told beyond the situation itself. */
export interface OpenSystemTaskOptions {
    /**
     * The open review of the same situation may be out of date: when its figures differ from the
     * new ones, close it as `cleared` (outcome `replaced`) and open the new one in the same
     * transaction; when they are the same, it is only touched, as without the option. It runs
     * after the redelivery check, so a redelivered event can never close the task its first
     * delivery opened.
     */
    replaceOpen?: true;
}

/**
 * The figures a review carries; some reasons have none.
 *
 * @param review - a new or a stored review
 */
const figuresOf = (review: TaskReview): unknown => ('params' in review ? review.params : undefined);

/**
 * Close one open task as `cleared`, with its outcome. One conditional write on the status read, so
 * staff closing at the same moment wins and this one steps aside.
 *
 * @param task - the open task, as read
 * @param now - the clock
 * @param outcome - how it ended, when there is more to say than "cleared"
 * @param session - the open transaction, when the close is part of one
 * @returns the closed task, or `null` when it moved first
 */
const closeSystemTask = (
    task: TaskDocument,
    now: Date,
    outcome?: TaskOutcome,
    session?: ClientSession
): Promise<TaskDocument | null> =>
    taskRepository.moveFrom(String(task._id), task.status, clear(now, outcome), session);

/**
 * The audit line of a system close; written after the close commits.
 *
 * @param task - the task that was closed
 */
const auditCleared = (task: TaskDocument): void =>
    recordAudit(systemCallerContext('Task'), {
        action: tasksAuditActions.SYSTEM_TASK_CLEARED,
        outcome: 'success',
        targetType: 'task',
        targetId: String(task._id),
        metadata: { kind: task.kind, reason: task.review?.reason }
    });

/**
 * Close the open review holding a key as `replaced`, inside the open transaction. Nothing open, or
 * a task staff moved first, closes nothing.
 *
 * @param openKey - the situation's dedup key
 * @param session - the open transaction
 * @returns the closed task, to be audited once the transaction commits
 */
const replaceOpenByKey = (openKey: string, session: ClientSession): Promise<TaskDocument | null> =>
    taskRepository
        .findOpenByKey(openKey, session)
        .then((task) =>
            task ? closeSystemTask(task, new Date(), { code: 'replaced' }, session) : null
        );

/**
 * Open one task for a situation, or stamp the open one seen again. Announces `task.opened`
 * (through the transactional outbox) only on an insert: a repeat tells nobody twice. With
 * `replaceOpen`, an open review whose figures differ is closed and replaced instead.
 *
 * @param opening - the situation
 * @param meta - the event's delivery facts; its `eventId` makes a redelivery a no-op
 * @param options - see {@link OpenSystemTaskOptions}
 */
export const openSystemTask = (
    opening: SystemOpening,
    meta: DomainEventMeta,
    options: OpenSystemTaskOptions = {}
): Promise<void> => {
    const openKey = openKeyOf(opening.review.reason, opening.links);
    const now = new Date();
    const touch = () => taskRepository.touchOpen(openKey, meta.eventId, now).then(() => undefined);

    /**
     * The task and its `task.opened` row commit together: a crash or a failing listener cannot
     * lose the notice, the relay redelivers it. The duplicate-key catch wraps the WHOLE
     * transaction, so a lost race rolls back its row too and falls through to a touch.
     */
    const open = () =>
        announceInTransaction(
            (session) =>
                (options.replaceOpen
                    ? replaceOpenByKey(openKey, session)
                    : Promise.resolve(null)
                ).then((cleared) =>
                    taskRepository
                        .insertSystem(
                            {
                                kind: opening.kind,
                                routeSet: opening.routeSet,
                                ...(opening.work ? { work: opening.work } : {}),
                                links: opening.links,
                                review: opening.review,
                                openKey,
                                ...(opening.subjectId ? { subjectId: opening.subjectId } : {}),
                                dueAt: opening.dueAt,
                                ...(opening.noDueSoon ? { noDueSoon: opening.noDueSoon } : {}),
                                eventId: meta.eventId,
                                now
                            },
                            session
                        )
                        .then((created) => ({ created, cleared }))
                ),
            ({ created }) => ({
                name: TASK_OPENED,
                payload: taskFactOf(created),
                aggregateId: String(created._id)
            })
        )
            .then(({ created, cleared }) =>
                // After the commit: an audit line for a task that rolled back would be a lie.
                {
                    if (cleared) auditCleared(cleared);
                    recordAudit(systemCallerContext('Task'), {
                        action: tasksAuditActions.SYSTEM_TASK_OPENED,
                        outcome: 'success',
                        targetType: 'task',
                        targetId: String(created._id),
                        metadata: { kind: created.kind, reason: created.review?.reason }
                    });
                }
            )
            // Another event opened it first: this one only touches.
            .catch((error: unknown) => {
                if (!isDuplicateKey(error)) throw error;
                return touch();
            });

    const seen = meta.eventId ? taskRepository.sawEvent(meta.eventId) : Promise.resolve(false);
    return seen.then((replayed) => {
        if (replayed) return undefined;
        if (!options.replaceOpen) return open();
        // The same figures again: nothing changed, so staff keep their task (and its assignee).
        return taskRepository
            .findOpenByKey(openKey)
            .then((current) =>
                current?.review &&
                isDeepStrictEqual(figuresOf(current.review), figuresOf(opening.review))
                    ? touch()
                    : open()
            );
    });
};

/**
 * Close the open system tasks a filter matches, as `cleared`. Each close is one conditional
 * write on the status read, so staff closing at the same moment wins and this one steps aside.
 *
 * @param filter - which open tasks the ending situation closes
 * @param outcome - how it ended, stored on each task it closes
 */
const clearMatching = (filter: Record<string, unknown>, outcome?: TaskOutcome): Promise<void> => {
    const now = new Date();
    return taskRepository
        .findOpenSystem(filter)
        .then((open) =>
            Promise.all(
                open.map((task) =>
                    closeSystemTask(task, now, outcome).then((moved) => {
                        if (moved) auditCleared(moved);
                    })
                )
            )
        )
        .then(() => undefined);
};

/**
 * Close the open reviews of the given reasons that name a record, as `cleared`. The door a module
 * that owns a situation's ending uses: no permission check, because the ending is a fact, not a
 * request.
 *
 * @param reasons - the reasons the ending situation can have opened
 * @param link - a record the review names
 * @param outcome - how the situation ended, stored on each review closed
 */
export const clearSystemTasks = (
    reasons: readonly TaskReason[],
    link: TaskLink,
    outcome?: TaskOutcome
): Promise<void> =>
    clearMatching(
        {
            'review.reason': { $in: reasons },
            links: { $elemMatch: { type: link.type, id: link.id } }
        },
        outcome
    );
