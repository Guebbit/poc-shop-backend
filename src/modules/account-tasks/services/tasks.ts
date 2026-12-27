/**
 * @module
 * The account to-dos: a failed data export opens one to-do per person, a later ready export closes
 * it. The tasks engine does the writing and the dedup (`taskService.openSystemTask` /
 * `clearSystemTasks`); this file only says which event is which situation.
 *
 * @see docs/modules/account-tasks.md#its-neighbourhood
 */

import { TaskLinkType, TaskReason } from '@types';
import { logger } from '@infrastructure/adapters/logger';
import { fillPath, linkTemplate, ownLinkRows } from '@infrastructure/http/frontend-link';
import type { DomainEventMap, DomainEventMeta } from '@kernel/events';
import { taskService } from '@modules/tasks';
import { exportFailedOpening } from '../domain';

/** The account screen the to-do links to: the `user` row of `users`' `frontend-links.yaml`. */
const STAFF_PAGES = ownLinkRows('staffPages', { user: linkTemplate });

/**
 * Log a handler's failure and let the outbox redeliver: a missed open is a lost task, so the
 * error propagates after it is logged.
 *
 * @param name - the event, for the log
 * @param work - the handler's work
 */
const guarded = (name: string, work: () => Promise<void>): Promise<void> =>
    work().catch((error: unknown) => {
        logger.error({ message: `account-tasks: could not handle ${name}`, error });
        throw error;
    });

/** The event handlers `module.ts` subscribes. */
export const accountTasks = {
    /** `account.export_failed`: a person is owed their file. */
    onExportFailed: (payload: DomainEventMap['account.export_failed'], meta: DomainEventMeta) =>
        guarded('account.export_failed', () =>
            taskService.openSystemTask(
                {
                    ...exportFailedOpening(payload, new Date()),
                    work: fillPath(STAFF_PAGES.user, { id: payload.userId })
                },
                meta
            )
        ),

    /** `account.export_ready`: a later export is what closes an earlier failure. */
    onExportReady: (payload: DomainEventMap['account.export_ready']) =>
        guarded('account.export_ready', () =>
            taskService.clearSystemTasks([TaskReason.export_failed], {
                type: TaskLinkType.user,
                id: payload.userId
            })
        )
};
