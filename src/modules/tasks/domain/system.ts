/**
 * @module
 * What each situation this module owns opens, as pure data: the kind, the record it is about, the
 * set that works it, the words staff read and the date it is due. A producer's event goes in; a
 * task's first facts come out. The dedup key and the write are other files' business.
 *
 * Every opener names its own route set, so jurisdiction needs no table of kinds here: a module
 * that adds kinds (see `shop-tasks`) hands its own `SystemOpening` to `taskService`.
 *
 * Texts are English and carry ids only, never a name or an address: they sit in the inbox of
 * every staff member who holds the set, and the linked record has the rest.
 */

import type { PermissionSetName } from '@api/permission-vocabulary';
import type { TaskKind, TaskLinkType } from '@types';

/** The first facts of a system task. */
export interface SystemOpening {
    /** The situation. */
    kind: TaskKind;
    /** The permission set that works it; its holders are who hear of it. */
    routeSet: PermissionSetName;
    /** The record it is about. */
    link: { type: TaskLinkType; id: string };
    /**
     * The staff screen that does the work, as a path under the staff frontend's locale
     * (`orders/<id>`, `sales/payments?tab=attention`). Opaque here: only the opener knows its screens.
     */
    work?: string;
    /** The account it is about, when there is one: the export and erasure follow it. */
    subjectId?: string;
    /** The inbox line. */
    subject: string;
    /** The task's body. */
    message: string;
    /** When it is overdue. */
    dueAt: Date;
    /** Set for a task that waits on someone else for weeks: no "due soon" reminder is sent. */
    noDueSoon?: true;
}
