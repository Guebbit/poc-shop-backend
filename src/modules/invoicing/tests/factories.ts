/**
 * @module
 * Invoicing test helpers — the invoice a fire-and-forget `ORDER_STATUS_CHANGED` listener freezes,
 * waited for through its own door, and the settings entry that decides whether a paid order gets one.
 */

import { Types } from 'mongoose';
import { eventually } from '@tests/eventually';
import { asAdmin, callerContextAs } from '@tests/callers';
import { settleOutboxNudges } from '@kernel/outbox';
import { createUser } from '@modules/users/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { payByCard, refundForReturn, refundOrderPayment } from '@modules/payments/tests/factories';
import { insertSettledReturn, type SettledReturn } from '@modules/returns/tests/factories';
import type { CreateCreditNoteRequest } from '@types';
import { correctInvoice } from '../services/correct-invoice';
import { issueCreditByHand as creditByHandService } from '../services/credit-by-hand';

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

/**
 * A paid order of the lines given, its document frozen. Paid by card, so it has a payment a refund
 * can be opened on.
 *
 * @param lines - one product each: its price, tax class and quantity
 * @param policy - `never` keeps a sale record instead of an invoice
 * @returns the order's id and the product ids, in the lines' order
 */
export const paidOrderOf = async (
    lines: (Pick<NonNullable<Parameters<typeof createProduct>[0]>, 'price' | 'taxClass'> & {
        quantity: number;
    })[],
    policy: 'always' | 'never' = 'always'
): Promise<{ orderId: string; productIds: string[] }> => {
    await seedInvoicingSetting({ consumerInvoicePolicy: policy });
    const user = await buyer();
    // One at a time: the order's lines must stand in the order given.
    const items: ReturnType<typeof toOrderItem>[] = [];
    const productIds: string[] = [];
    for (const { price, taxClass, quantity } of lines) {
        const product = await createProduct({ price, taxClass });
        items.push(toOrderItem(product, quantity));
        productIds.push(String(product._id));
    }
    const order = await createOrder(user, items);
    const orderId = String(order._id);
    await payByCard(order, user);
    await settleOutboxNudges();
    await waitForInvoice(orderId);
    return { orderId, productIds };
};

/**
 * A paid order of a 100.00 lamp at the standard rate and four 15.00 books at the reduced one: 160.00.
 *
 * @param policy - `never` keeps a sale record instead of an invoice
 * @param withBooks - `false` makes a one-product order of the lamp alone
 */
export const paidOrder = async (
    policy: 'always' | 'never' = 'always',
    withBooks = true
): Promise<{ orderId: string; lamp: string; book: string }> => {
    const { orderId, productIds } = await paidOrderOf(
        [
            { price: '100.00', taxClass: 'standard', quantity: 1 },
            ...(withBooks ? [{ price: '15.00', taxClass: 'reduced' as const, quantity: 4 }] : [])
        ],
        policy
    );
    // A lamp-only order has no book: its callers never name one.
    return { orderId, lamp: productIds[0], book: productIds[1] ?? '' };
};

/** Staff issue a credit note by hand; throws when it is refused. */
export const byHand = async (orderId: string, asked: Omit<CreateCreditNoteRequest, 'reason'>) => {
    const answer = await creditByHandService(
        orderId,
        { reason: 'By hand', ...asked },
        callerContextAs('admin')
    );
    if (!answer.success) throw new Error('the note by hand was refused');
    await settleOutboxNudges();
    return answer.data;
};

/** One unit of a product, the way a note or a return names goods. */
export const one = (productId: string) => [{ productId, quantity: 1 }];

/** Staff refund money with no goods named; no `amount` is everything left. */
export const refund = async (orderId: string, amount?: string) => {
    const answer = await refundOrderPayment(
        orderId,
        asAdmin(),
        callerContextAs('admin'),
        amount === undefined ? undefined : { amount }
    );
    if (!answer.success) throw new Error('the refund was refused');
    await settleOutboxNudges();
};

/** A return comes back and its refund is paid. */
export const returned = async (
    orderId: string,
    lines: SettledReturn['lines'],
    amount: string,
    over: Partial<SettledReturn> = {}
) => {
    await insertSettledReturn({ orderId, lines, ...over });
    const sent = await refundForReturn(
        orderId,
        {
            returnId: new Types.ObjectId().toString(),
            amount,
            lines: [...lines],
            shipping: '0.00'
        },
        callerContextAs('admin')
    );
    if (sent !== 'settled') throw new Error(`the return's refund did not settle: ${String(sent)}`);
    await settleOutboxNudges();
};

/** A billing correction: the invoice is reissued without the lines already credited away. */
export const corrected = async (orderId: string) => {
    await correctInvoice(orderId, 'event-1');
    await settleOutboxNudges();
};
