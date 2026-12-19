/**
 * @module
 * Contact requests: anyone may file one, admins read and triage them. A message sent while signed
 * in records the sender's account; an anonymous one only the address typed. The export and the
 * erasure take both (see `./domain/ownership`). Announces `task.opened` / `task.assigned`; `notifications` does the telling.
 *
 * @see docs/modules/tasks.md#its-neighbourhood
 */

import path from 'node:path';
import type { AppModule } from '@kernel/registry';
import { router } from './routes';
import { tasksJobs } from './jobs';
import { tasksRateLimits } from './rate-limits';
import { taskService } from './services';
import { tasksConfig } from './config';
import { tasksAuditActions } from './audit';

/** This module's manifest entry: public contact form, keyed triage (`tasks.*`). */
export default {
    name: 'tasks',
    mounts: [{ basePath: '/tasks', routes: router }],
    config: [tasksConfig.slice],
    /** The contact-form budgets — see `./rate-limits.ts`. */
    rateLimits: tasksRateLimits,
    jobs: tasksJobs,
    staffReadPurposes: { [tasksAuditActions.ADMIN_TASK_VIEWED]: 'handling your request' },
    personalData: [
        {
            section: 'tasks',
            /**
             * Always an array: the section is required in the contract. The set is the one
             * `erase` removes (`./domain/ownership`).
             */
            collect: (subject) => taskService.findOwnTasksForExport(subject),
            // Inside the hard-delete transaction only, never at the reversible lock.
            erase: (subject, session) => taskService.eraseOwnTasks(subject, session)
        },
        {
            /**
             * The tasks the system opened about the person, staff ids withheld. Erased by the
             * first section's hook, which owns the whole collection.
             */
            section: 'systemTasks',
            collect: (subject) => taskService.findSystemTasksForExport(subject)
        }
    ],
    locales: path.join(__dirname, 'locales'),
    templates: path.join(__dirname, 'templates')
} satisfies AppModule;
