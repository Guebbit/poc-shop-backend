/**
 * @module
 * Domain events this module emits, declared in `./asyncapi.domain-events.yaml`. All are internal:
 * no webhook carries them. `notifications` turns `task.opened`, `overdue`, `due_soon` and
 * `assigned` into the staff's work notices, so a task is never alerted twice (once from its
 * producer event, once from here); `task.closed` is for the module that opened the review.
 */

import { DEPLOYMENT_TENANT_ID } from '@kernel/access/tenant';
import type { DomainEventMap, DomainEventName } from '@kernel/events';
import type { TaskResolution } from '@types';
import type { TaskDocument } from './model';

/**
 * What an event says a task is about: a review's reason and records, nothing for a message.
 *
 * @param task - the stored task
 */
export const reviewFactsOf = (task: Pick<TaskDocument, 'review' | 'links'>) => ({
    ...(task.review ? { reason: task.review.reason } : {}),
    ...(task.links ? { links: task.links.map(({ type, id }) => ({ type, id })) } : {})
});

/** The facts `task.opened`, `task.overdue` and `task.due_soon` carry about a task: one shape, built in one place. */
export const taskFactOf = (
    task: Pick<TaskDocument, '_id' | 'kind' | 'routeSet' | 'category' | 'work' | 'review' | 'links'>
): DomainEventMap['task.opened'] => ({
    tenantId: DEPLOYMENT_TENANT_ID,
    taskId: String(task._id),
    kind: task.kind,
    ...reviewFactsOf(task),
    routeSet: task.routeSet,
    ...(task.category ? { category: task.category } : {}),
    ...(task.work ? { work: task.work } : {})
});

/**
 * The facts of a staff close, for `task.closed`.
 *
 * @param task - the task that was closed
 * @param closedAt - when
 * @param resolution - how; absent when it was deleted
 */
export const closedFactOf = (
    task: Pick<TaskDocument, '_id' | 'kind' | 'review' | 'links'>,
    closedAt: Date,
    resolution?: TaskResolution
): DomainEventMap['task.closed'] => ({
    tenantId: DEPLOYMENT_TENANT_ID,
    taskId: String(task._id),
    kind: task.kind,
    ...reviewFactsOf(task),
    ...(resolution ? { resolution } : {}),
    closedAt: closedAt.toISOString()
});

/** The event name listeners subscribe to; the payload is in `DomainEventMap`. */
export const TASK_OPENED = 'task.opened' satisfies DomainEventName;

/** The event name for a task passing its due date. */
export const TASK_OVERDUE = 'task.overdue' satisfies DomainEventName;

/** The event name for a task about to pass its due date. */
export const TASK_DUE_SOON = 'task.due_soon' satisfies DomainEventName;

/** The event name for a task handed to one person. */
export const TASK_ASSIGNED = 'task.assigned' satisfies DomainEventName;

/** The event name for an open task staff closed: resolved, marked as spam or deleted. */
export const TASK_CLOSED = 'task.closed' satisfies DomainEventName;
