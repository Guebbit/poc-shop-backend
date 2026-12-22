/**
 * @module
 * Invoicing service — every operation a controller or an event listener may call into.
 * `issue-invoice.ts` freezes an invoice off `ORDER_STATUS_CHANGED`; `issue-credit-note.ts` freezes
 * a credit note per refund off `PAYMENT_REFUNDED`; `render.ts` turns either into PDF bytes through the
 * e-invoicing port.
 */

import { issueInvoice, findInvoiceForOrder } from './issue-invoice';
import { findCreditNotesForOrder, findCreditNoteForOrderById } from './issue-credit-note';
import { renderInvoicePdf, renderCreditNotePdf } from './render';
import { invoiceForCaller, creditNotesForCaller, creditNoteForCaller } from './for-caller';
import { digitalSalesCount } from './document-terms';
import {
    addSetting,
    bootstrapSettings,
    currentSetting,
    listSettings,
    readCurrent
} from './settings';
import {
    creditedLines,
    creditedUnits,
    hasCreditLeft,
    moneyBuckets,
    stampDutyByQuarter
} from './stats';

import { reencryptInvoices } from './reencrypt';
import { eraseDueBuyers } from './retention';
import { sweepTransmissions } from './transmission';

export type { RefundedInput } from './issue-credit-note';
export type { BuyerErasureReport } from './retention';
export type { DigitalSalesCount } from './document-terms';
export type { DocumentTotals, MoneyBucket, StampQuarter } from './stats';

/** The module's one door — every operation, so a sibling or a test reaches one place. */
export const invoicingService = {
    issueInvoice,
    findInvoiceForOrder,
    findCreditNotesForOrder,
    findCreditNoteForOrderById,
    invoiceForCaller,
    creditNotesForCaller,
    creditNoteForCaller,
    renderInvoicePdf,
    renderCreditNotePdf,
    moneyBuckets,
    stampDutyByQuarter,
    creditedLines,
    creditedUnits,
    digitalSalesCount,
    currentSetting,
    readCurrent,
    listSettings,
    addSetting,
    bootstrapSettings,
    hasCreditLeft,
    reencryptInvoices,
    eraseDueBuyers,
    sweepTransmissions
};
