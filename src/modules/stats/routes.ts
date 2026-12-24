/**
 * @module
 * The `/stats` router: reads only, all behind `read:Stats`, none of them in a shared cache — the
 * answer is the shop's money. A session, an API key or a personal token holding `read:Stats`: the
 * one rule is the whole decision, and a key or a token is made only by someone who holds it.
 *
 * @see docs/modules/stats.md#access
 */

import { Router } from 'express';
import { getAuth, isAuthOrCredential, requirePermission } from '@kernel/middlewares/authorizations';
import { privateNoCache } from '@infrastructure/http/middlewares/cache';
import {
    getCategoryStats,
    getCustomerStats,
    getOperationsStats,
    getPaymentMixStats,
    getPipelineStats,
    getProductSalesSeries,
    getProductStats,
    getSalesStats,
    getStampDutyStats
} from './controllers/get-stats';

/** Express router for the sales numbers. */
export const router = Router();

// `read:Stats` has no narrower sibling, so the plain guard is exact.
router.use(getAuth, isAuthOrCredential, requirePermission('read', 'Stats'));

// `privateNoCache`: the browser may keep its own copy, revalidated every time; never a shared cache.
router.get('/sales', privateNoCache, getSalesStats);
router.get('/stamp-duty', privateNoCache, getStampDutyStats);
router.get('/products', privateNoCache, getProductStats);
router.get('/products/:productId', privateNoCache, getProductSalesSeries);
router.get('/categories', privateNoCache, getCategoryStats);
router.get('/payments', privateNoCache, getPaymentMixStats);
router.get('/operations', privateNoCache, getOperationsStats);
router.get('/customers', privateNoCache, getCustomerStats);
router.get('/pipeline', privateNoCache, getPipelineStats);
