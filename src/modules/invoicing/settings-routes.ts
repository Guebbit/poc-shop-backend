/**
 * @module
 * Express router of the invoicing settings, mounted at `/invoicing` (`./module.ts`). The current
 * entry is read by guests at checkout, so it sits ABOVE the gate; the list and the add are staff
 * only, below `getAuth, isAuth`: a session, never an API key or a personal token.
 */

import { Router } from 'express';
import { getAuth, isAuth, requirePermission } from '@kernel/middlewares/authorizations';
import { privateNoCache } from '@infrastructure/http/middlewares/cache';
import {
    getCurrentInvoicingSetting,
    getInvoicingSettings,
    postInvoicingSetting
} from './controllers/invoicing-settings';

/** Express router for the invoicing settings. */
export const settingsRouter = Router();

// GET /invoicing/settings/current — public: a guest at checkout asks what to show.
settingsRouter.get('/settings/current', getAuth, privateNoCache, getCurrentInvoicingSetting);

settingsRouter.get(
    '/settings',
    getAuth,
    isAuth,
    requirePermission('readAll', 'InvoicingSetting'),
    privateNoCache,
    getInvoicingSettings
);
settingsRouter.post(
    '/settings',
    getAuth,
    isAuth,
    requirePermission('create', 'InvoicingSetting'),
    postInvoicingSetting
);
