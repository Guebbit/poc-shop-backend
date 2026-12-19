/**
 * @module
 * The account-tasks service: the event handlers `module.ts` subscribes, behind one door.
 */

import { accountTasks } from './tasks';

/** The service's public surface. */
export const accountTasksService = { ...accountTasks };
