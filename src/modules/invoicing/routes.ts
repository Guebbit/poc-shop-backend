/**
 * @module
 * Express router for invoicing's download routes — mounted at `/orders`, shared with `orders`'
 * own router (see `./module.ts`; the `account`/`addresses` split is the precedent). `getAuth` returns early
 * when a request already carries a resolved auth context, so mounting it here too costs nothing
 * beyond the first router that ran.
 *
 * `/:id/invoice` and `/:id/credit-notes` have two path segments (three with a credit note's own
 * id), so none ever collides with `orders`' own `/:id` (one segment) regardless of which router
 * runs first.
 *
 * @see docs/build/contract-fragmentation.md#which-fragment-owns-which-operation
 */

import { Router } from 'express';
import { getAuth, isAuth, requirePermission } from '@kernel/middlewares/authorizations';
import { privateNoCache } from '@infrastructure/http/middlewares/cache';
import { getOrderInvoice } from './controllers/get-order-invoice';
import { getOrderCreditNote } from './controllers/get-order-credit-note';
import { getOrderCreditNotes } from './controllers/get-order-credit-notes';
import { getOrderDebitNote } from './controllers/get-order-debit-note';
import { getOrderDebitNotes } from './controllers/get-order-debit-notes';
import {
    getOneOrderDocument,
    getOrderDocuments,
    postOrderDocumentSend
} from './controllers/order-documents';
import {
    postOrderCreditNote,
    postOrderCreditNoteReversal,
    postOrderLineCategory
} from './controllers/order-credit-by-hand';
import { idempotencyKey } from '@infrastructure/http/middlewares/idempotency';
import { invoicingLimiter } from './rate-limits';

/** Express router for invoicing's download routes. */
export const router = Router();

// Everything below needs a signed-in user: `getAuth` resolves the session, `isAuth` refuses none.
router.use(getAuth, isAuth);

/**
 * GET /orders/:id/invoice — not in the JSON cache: caching PDF bytes there would only ever
 * hold the first byte range express actually flushed. The PDF store (`services/render.ts`)
 * keeps the bytes instead. `invoicingLimiter` guards the Chromium launch a render spawns.
 */
router.get('/:id/invoice', invoicingLimiter, getOrderInvoice);

// GET /orders/:id/credit-notes — the list; a plain read, so no PDF limiter.
router.get('/:id/credit-notes', getOrderCreditNotes);

// GET /orders/:id/credit-notes/:creditNoteId — same reasoning as the invoice route above.
router.get('/:id/credit-notes/:creditNoteId', invoicingLimiter, getOrderCreditNote);

// GET /orders/:id/debit-notes and /:debitNoteId — the credit notes' twins, for the debit notes staff reverse them with.
router.get('/:id/debit-notes', getOrderDebitNotes);
router.get('/:id/debit-notes/:debitNoteId', invoicingLimiter, getOrderDebitNote);

// The staff routes: a session only. A credit note by hand, its reversal and a line-category fix issue
// a numbered legal document, so a retry carries an `Idempotency-Key` and a repeat of the same key issues nothing twice.
// `create:CreditNote` carries a critical step-up, enforced with the permission.
router.post(
    '/:id/credit-notes',
    requirePermission('create', 'CreditNote'),
    idempotencyKey,
    postOrderCreditNote
);
// A verb in the path: a reversal is an action on a note, not a resource of its own.
router.post(
    '/:id/credit-notes/:creditNoteId/reverse',
    requirePermission('create', 'CreditNote'),
    idempotencyKey,
    postOrderCreditNoteReversal
);
router.post(
    '/:id/invoice/line-category',
    requirePermission('create', 'CreditNote'),
    idempotencyKey,
    postOrderLineCategory
);

// The documents of an order, for staff who may see payments.
router.get(
    '/:id/documents',
    requirePermission('readAll', 'Payment'),
    privateNoCache,
    getOrderDocuments
);
router.get(
    '/:id/documents/:documentId',
    requirePermission('readAll', 'Payment'),
    privateNoCache,
    getOneOrderDocument
);
router.post(
    '/:id/documents/:documentId/send',
    requirePermission('updateAll', 'Order'),
    requirePermission('readAll', 'Payment'),
    idempotencyKey,
    postOrderDocumentSend
);
