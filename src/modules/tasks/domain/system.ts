/**
 * @module
 * The first facts of a system task, as pure data. Every one is a review.
 *
 * Shape:    `SystemOpening`, what every opener hands to `taskService.openSystemTask`.
 * Openers:  `shop-tasks`, `account-tasks`; each declares its own and is tested beside it.
 * Not here: the dedup key and the write.
 *
 * Every opener names its own route set, so jurisdiction needs no table of reasons here: a module
 * that adds reasons (see `shop-tasks`) hands its own `SystemOpening` to `taskService`.
 *
 * A review carries no text: the reason and its figures are what the client words, and no name or
 * address is ever a figure.
 */

import type { PermissionSetName } from '@api/permission-vocabulary';
import type { TaskKind, TaskLink, TaskReview } from '@types';

/** The first facts of a system task. */
export interface SystemOpening {
    /** Every system task is a review. */
    kind: typeof TaskKind.review;
    /** Why it was opened, with that reason's figures. */
    review: TaskReview;
    /** The permission set that works it; its holders are who hear of it. */
    routeSet: PermissionSetName;
    /** The records it is about, the one it is opened for first. At most three. */
    links: TaskLink[];
    /**
     * The staff screen that does the work, as a path under the staff frontend's locale
     * (`orders/<id>`, `sales/payments?tab=attention`). Opaque here: only the opener knows its screens.
     */
    work?: string;
    /** The account it is about, when there is one: the export and erasure follow it. */
    subjectId?: string;
    /** When it is overdue. */
    dueAt: Date;
    /** Set for a task that waits on someone else for weeks: no "due soon" reminder is sent. */
    noDueSoon?: true;
}
