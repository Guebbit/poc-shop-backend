/**
 * @module
 * What a failed data export opens, as pure data. The text carries the account id only, never a
 * name or an address: it sits in the inbox of every staff member who holds the set.
 */

import { TaskKind, TaskLinkType } from '@types';
import type { PermissionSetName } from '@api/permission-vocabulary';
import { HOUR_MS } from '@domain-primitives/time';

/**
 * The first facts of an account to-do: `tasks`' `SystemOpening` without `work`. Declared here,
 * structurally, because a domain file may not import a sibling module. The service adds the staff
 * screen and hands the result to `tasks`, where the compiler checks the match.
 */
export interface AccountOpening {
    /** The situation. */
    kind: TaskKind;
    /** The permission set that works it; its holders are who hear of it. */
    routeSet: PermissionSetName;
    /** The record it is about. */
    link: { type: TaskLinkType; id: string };
    /** The account it is about: the export and erasure follow it. */
    subjectId: string;
    /** The inbox line. */
    subject: string;
    /** The task's body. */
    message: string;
    /** When it is overdue. */
    dueAt: Date;
}

/** How long a person has to look at a failed export. */
const REVIEW_WINDOW_MS = 72 * HOUR_MS;

/**
 * A data export that could not be built: the person is still owed their file. The to-do links to
 * the person, not to the export, so one to-do stays open per person and a later ready export
 * closes it.
 *
 * @param failure.userId - whose export it is
 * @param now - the clock
 */
export const exportFailedOpening = (failure: { userId: string }, now: Date): AccountOpening => ({
    kind: TaskKind.export_failed,
    routeSet: 'UserErasure',
    link: { type: TaskLinkType.user, id: failure.userId },
    subjectId: failure.userId,
    subject: 'Data export failed',
    message: `The data export of account ${failure.userId} failed. The person is owed their file within a month: ask them to request it again, or find out why it failed.`,
    dueAt: new Date(now.getTime() + REVIEW_WINDOW_MS)
});
