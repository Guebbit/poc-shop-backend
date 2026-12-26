/**
 * @module
 * What a failed data export opens, as pure data: a review that names the account and nothing else.
 */

import { TaskKind, TaskLinkType, TaskReason } from '@types';
import type { TaskLink, TaskReview } from '@types';
import type { PermissionSetName } from '@api/permission-vocabulary';
import { HOUR_MS } from '@domain-primitives/time';

/**
 * The first facts of an account to-do: `tasks`' `SystemOpening` without `work`. Declared here,
 * structurally, because a domain file may not import a sibling module. The service adds the staff
 * screen and hands the result to `tasks`, where the compiler checks the match.
 */
export interface AccountOpening {
    /** Every system task is a review. */
    kind: typeof TaskKind.review;
    /** Why it was opened. */
    review: TaskReview;
    /** The permission set that works it; its holders are who hear of it. */
    routeSet: PermissionSetName;
    /** The records it is about. */
    links: TaskLink[];
    /** The account it is about: the export and erasure follow it. */
    subjectId: string;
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
    kind: TaskKind.review,
    review: { reason: TaskReason.export_failed },
    routeSet: 'UserErasure',
    links: [{ type: TaskLinkType.user, id: failure.userId }],
    subjectId: failure.userId,
    dueAt: new Date(now.getTime() + REVIEW_WINDOW_MS)
});
