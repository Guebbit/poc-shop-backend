/**
 * @module
 * Invoicing test helpers — the invoice a fire-and-forget `ORDER_STATUS_CHANGED` listener freezes,
 * waited for through its own door, and the settings entry that decides whether a paid order gets one.
 */

import { eventually } from '@tests/eventually';
import { createUser } from '@modules/users/tests/factories';

/**
 * Freeze a credit note from the amounts given, for a sibling's test of what reads one. Not on
 * `invoicingService`: only this module's own `payment.refunded` listener runs it in production.
 */
export { issueCreditNote } from '../services/issue-credit-note';

/** Staff's own two writes, for a sibling's test of what reads a goodwill note and its reversal. */
export { issueCreditByHand } from '../services/credit-by-hand';
export { reverseCreditNote } from '../services/reverse-credit-note';
import { invoicingRepository, invoicingSettingRepository } from '../repository';
import type { InvoicingSettingRow } from '../model';

/**
 * Waits for the invoice (or the sale record, which is stored beside it) of `orderId` to be frozen,
 * then returns it.
 *
 * @param orderId - the order that reached paid
 * @throws {Error} when no invoice was frozen within the polling window
 */
export const waitForInvoice = async (orderId: string) => {
    await eventually(() => invoicingRepository.findInvoiceByOrderId(orderId).then(Boolean));
    const invoice = await invoicingRepository.findInvoiceByOrderId(orderId);
    if (!invoice) throw new Error('the invoice was never frozen');
    return invoice;
};

/**
 * Write one invoicing settings entry, past the service: `setupTestDb` wipes the store before each
 * test, and without an entry every paid order is kept as a sale record, never an invoice. The
 * default is `always`, so a test of what an invoice does gets one without asking; pass a policy to
 * test the others.
 *
 * @param overrides - the fields the test cares about
 * @returns the stored entry
 */
export const seedInvoicingSetting = (overrides: Partial<Omit<InvoicingSettingRow, 'id'>> = {}) =>
    invoicingSettingRepository.create({
        consumerInvoicePolicy: 'always',
        askedIds: [],
        stopMark: '9000.00',
        createdAt: new Date(),
        createdBy: 'test',
        ...overrides
    });

/** Makes each buyer of `buyer()` its own account. */
let buyers = 0;

/**
 * A new account, distinct from every other this process made: for a test that places orders for
 * several buyers, where `createUser()`'s one fixed address would collide.
 * @returns the account
 */
export const buyer = () => {
    buyers += 1;
    return createUser({
        email: `buyer${String(buyers)}@example.com`,
        username: `buyer${String(buyers)}`
    });
};
