/**
 * @module
 * A task's lifecycle. `status` is read-only on the wire: it moves
 * only through three doors (`resolve`, `mark-spam`, `reopen`) and through assignment (`new` <->
 * `in_progress`). Each door here is a pure function from the task's facts to the write it owes, or
 * to the refusal.
 *
 *   open   = new | in_progress     closed = resolved | spam
 *
 * Closing stamps `closedAt` (the retention clock), `resolution` and unsets `openKey` (the dedup
 * key). Reopening undoes all three. `dueAt` is NOT touched by any door: the clock belongs to the
 * situation (an FTC deadline does not restart because staff reopened), not to the reopen.
 *
 * @see docs/modules/tasks.md#lifecycle
 */

import { TaskStatus } from '@types';
import type { TaskLink, TaskOutcome, TaskReason } from '@types';
import { DAY_MS } from '@domain-primitives/time';

/** The facts a transition reads. */
export interface TaskFacts {
    status: TaskStatus;
    closedAt?: Date;
    respondedAt?: Date;
    assigned: boolean;
    openKey?: string;
    /** Absent on a contact message. */
    reason?: TaskReason;
    links?: readonly TaskLink[];
}

/** The write a transition owes: fields to set, fields to unset. */
export interface TaskPatch {
    set: Record<string, unknown>;
    unset: string[];
}

/** Why a door refused. */
export type TaskRefusal = 'already_resolved' | 'already_spam' | 'already_open';

/** A door's answer. */
export type Transition = { patch: TaskPatch } | { refusal: TaskRefusal };

/**
 * How far ahead of a deadline the one "due soon" reminder is sent, and the shortest task life
 * that earns one: a task opened with less than this to live gets none (it would be told at once).
 */
export const DUE_SOON_MS = 3 * DAY_MS;

/** The statuses that still owe work. */
export const OPEN_STATUSES: readonly TaskStatus[] = [TaskStatus.new, TaskStatus.in_progress];

/**
 * Whether a status is one that still owes work.
 *
 * @param status - the task's status
 */
export const isOpen = (status: TaskStatus): boolean => OPEN_STATUSES.includes(status);

/**
 * The dedup key of an open review: one per reason and set of links, in any order. A visitor
 * message has none (two people may ask the same thing).
 *
 * @param reason - why the review was opened
 * @param links - the records it is about
 */
export const openKeyOf = (reason: TaskReason, links: readonly TaskLink[]): string =>
    `review:${reason}:${links
        .map(({ type, id }) => `${type}:${id}`)
        .toSorted()
        .join('|')}`;

/** The status a freshly filed task starts at: `spam` is closed at birth. */
export const initialTaskStatus = (suspectedSpam: boolean): TaskStatus =>
    suspectedSpam ? TaskStatus.spam : TaskStatus.new;

/**
 * Staff resolve a task: from `new`, `in_progress` or `spam`. `closedAt` is kept when the task
 * was already closed (spam to resolved), `respondedAt` stamps once.
 *
 * @param task - its facts
 * @param now - the clock
 */
export const resolve = (task: TaskFacts, now: Date): Transition =>
    task.status === TaskStatus.resolved
        ? { refusal: 'already_resolved' }
        : {
              patch: {
                  set: {
                      status: TaskStatus.resolved,
                      resolution: 'staff',
                      closedAt: task.closedAt ?? now,
                      respondedAt: task.respondedAt ?? now
                  },
                  unset: ['openKey']
              }
          };

/**
 * Staff mark a task as spam: from `new`, `in_progress` or `resolved`. Same stamps as a
 * resolve, with `resolution: spam` and no `respondedAt`.
 *
 * @param task - its facts
 * @param now - the clock
 */
export const markSpam = (task: TaskFacts, now: Date): Transition =>
    task.status === TaskStatus.spam
        ? { refusal: 'already_spam' }
        : {
              patch: {
                  set: {
                      status: TaskStatus.spam,
                      resolution: 'spam',
                      closedAt: task.closedAt ?? now
                  },
                  unset: ['openKey']
              }
          };

/**
 * Staff reopen a closed task: to `in_progress` when it has an assignee, else `new`. Unsets
 * `closedAt` (so the retention clock stops), `resolution` and `outcome`, and restores the dedup
 * key of a review.
 *
 * @param task - its facts
 */
export const reopen = (task: TaskFacts): Transition =>
    isOpen(task.status)
        ? { refusal: 'already_open' }
        : {
              patch: {
                  set: {
                      status: task.assigned ? TaskStatus.in_progress : TaskStatus.new,
                      ...(task.reason ? { openKey: openKeyOf(task.reason, task.links ?? []) } : {})
                  },
                  unset: ['closedAt', 'resolution', 'outcome']
              }
          };

/**
 * The system closes a task because the situation it was opened for ended: `resolved`, with
 * `resolution: cleared` so "the system closed it" shows. The caller applies it only to a task
 * that is still open, so a task staff closed first is never touched; notes are kept.
 *
 * @param now - the clock
 * @param outcome - how the situation ended, when there is more to say than "cleared"
 */
export const clear = (now: Date, outcome?: TaskOutcome): TaskPatch => ({
    set: {
        status: TaskStatus.resolved,
        resolution: 'cleared',
        closedAt: now,
        ...(outcome ? { outcome } : {})
    },
    unset: ['openKey']
});
