/**
 * @module
 * In any module: the route table. Public routes sit ABOVE one router.use(getAuth, isAuth) and
 * everything below it is signed-in, so which half a route is in is decided by where it is typed.
 * Each mount states the one key its own action needs.
 * Here: nothing is public; everything sits below one router.use(getAuth, isAuthOrCredential) gate.
 * Each kind is a list and an add; there is no read by id, no update and no delete.
 *
 * @see docs/understand/request-flow.md#what-each-layer-does
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import { Router } from 'express';
import { getAuth, isAuthOrCredential, requirePermission } from '@kernel/middlewares/authorizations';
import { privateNoCache } from '@infrastructure/http/middlewares/cache';
import { getCountrySettings } from './controllers/get-country-settings';
import { getExemptionReasons } from './controllers/get-exemption-reasons';
import { getTaxRates } from './controllers/get-tax-rates';
import { postCountrySetting } from './controllers/post-country-setting';
import { postExemptionReason } from './controllers/post-exemption-reason';
import { postTaxRate } from './controllers/post-tax-rate';

/** Express router for tax-rules endpoints (admin only). */
export const router = Router();

// Positional: guards every route below it, none above.
router.use(getAuth, isAuthOrCredential);

// privateNoCache: the browser may keep its own copy, revalidated every time. Never Redis-cached,
// because this is one admin's view, not a shared answer.
router.get('/rates', requirePermission('read', 'TaxRule'), privateNoCache, getTaxRates);
router.post('/rates', requirePermission('create', 'TaxRule'), postTaxRate);

router.get(
    '/exemption-reasons',
    requirePermission('read', 'TaxRule'),
    privateNoCache,
    getExemptionReasons
);
router.post('/exemption-reasons', requirePermission('create', 'TaxRule'), postExemptionReason);

router.get(
    '/country-settings',
    requirePermission('read', 'TaxRule'),
    privateNoCache,
    getCountrySettings
);
router.post('/country-settings', requirePermission('create', 'TaxRule'), postCountrySetting);
