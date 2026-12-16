/**
 * @module
 * In any module: the manifest below is everything this module asks the application to do for it.
 * Each optional capability is one entry here plus its own files, and each can be deleted alone.
 * Here: the dated, add-only VAT entries (rates, exemption reasons, country settings) an admin
 * lists and adds, and the two reads the rest of the app asks. It reaches no other module's data.
 *
 * @see docs/understand/modules.md#the-module-template
 * @see docs/modules/tax-rules.md#its-neighbourhood
 */

import path from 'node:path';
import type { AppModule } from '@kernel/registry';
import { router } from './routes';

/** This module's manifest entry: one admin router, guarded by the TaxRule permissions. */
export default {
    name: 'tax-rules',
    mounts: [{ basePath: '/tax-rules', routes: router }],
    // 'none': an entry's `createdBy` is a user id kept as an audit fact, like the audit trail's
    // own actor; no entry holds a name, an address or any other personal field.
    personalData: 'none',
    locales: path.join(__dirname, 'locales')
} satisfies AppModule;
