/**
 * @module
 * The account's to-dos. Subscribes to the data export's two events: a failure opens one to-do for
 * the staff who erase accounts (`tasks` does the writing), a later ready export closes it. It has
 * no collection and no route.
 *
 * No producer imports this module: delete it and a failed export simply has no listener.
 *
 * @see docs/modules/account-tasks.md#its-neighbourhood
 */

import type { AppModule } from '@kernel/registry';
import { onDomainEvent } from '@kernel/events';
import { ACCOUNT_EXPORT_FAILED, ACCOUNT_EXPORT_READY } from '@modules/account';
import { accountTasksService } from './services';

/** This module's manifest entry: the two event subscriptions. */
export default {
    name: 'account-tasks',
    /** Writes through `tasks`, which exports and erases its own rows. */
    personalData: 'none',
    subscribe: () => {
        onDomainEvent(ACCOUNT_EXPORT_FAILED, accountTasksService.onExportFailed);
        onDomainEvent(ACCOUNT_EXPORT_READY, accountTasksService.onExportReady);
    }
} satisfies AppModule;
