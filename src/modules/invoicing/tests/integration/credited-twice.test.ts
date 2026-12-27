/**
 * @module
 * A credit note staff issued by hand, then a refund's own note, through the real services: which of
 * `invoicing.credited_twice` and `invoicing.credit_note_short` the refund writes, if any.
 *
 * The order is a 100.00 lamp at the standard rate and four 15.00 books at the reduced one: 160.00.
 */

import { Types } from 'mongoose';
import { setupTestDb } from '@tests/setup-test-db';
import { registerModules } from '@kernel/registry';
import { emitDomainEvent, resetDomainEvents, type DomainEventMap } from '@kernel/events';
import { outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import usersModule from '@modules/users/module';
import productsModule from '@modules/products/module';
import inventoryModule from '@modules/inventory/module';
import ordersModule from '@modules/orders/module';
import paymentsModule from '@modules/payments/module';
import invoicingModule from '@modules/invoicing/module';
import { payByCard, refundForReturn, refundOrderPayment } from '@modules/payments/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { insertSettledReturn, type SettledReturn } from '@modules/returns/tests/factories';
import { seedStartingRates } from '@modules/tax-rules/tests/factories';
import { asAdmin, callerContextAs } from '@tests/callers';
import type { CreateCreditNoteRequest } from '@types';
import { invoicingRepository } from '../../repository';
import {
    buyer,
    issueCreditByHand,
    issueCreditNote,
    reverseCreditNote,
    seedInvoicingSetting,
    waitForInvoice
} from '../factories';
import { correctInvoice } from '../../services/correct-invoice';
import { goodsOf } from '../../services/documents';
import { hasCreditLeft } from '../../services/stats';

setupTestDb();
beforeEach(seedStartingRates);

beforeEach(() => {
    registerModules([
        usersModule,
        productsModule,
        inventoryModule,
        ordersModule,
        paymentsModule,
        invoicingModule
    ]);
});

afterEach(() => resetDomainEvents());

/** The order's lines: product ids, and how many of each. */
interface Shop {
    orderId: string;
    lamp: string;
    book: string;
}

/**
 * A paid order of the lamp and the books, its document frozen.
 *
 * @param policy - `never` keeps a sale record instead of an invoice
 * @param withBooks - `false` makes a one-product order of the lamp alone
 */
const paidOrder = async (
    policy: 'always' | 'never' = 'always',
    withBooks = true
): Promise<Shop> => {
    await seedInvoicingSetting({ consumerInvoicePolicy: policy });
    const user = await buyer();
    const lamp = await createProduct({ price: '100.00', taxClass: 'standard' });
    const book = await createProduct({ price: '15.00', taxClass: 'reduced' });
    const order = await createOrder(user, [
        toOrderItem(lamp, 1),
        ...(withBooks ? [toOrderItem(book, 4)] : [])
    ]);
    const orderId = String(order._id);
    await payByCard(order, user);
    await settleOutboxNudges();
    await waitForInvoice(orderId);
    return { orderId, lamp: String(lamp._id), book: String(book._id) };
};

/** Staff issue a credit note by hand. */
const byHand = async (orderId: string, asked: Omit<CreateCreditNoteRequest, 'reason'>) => {
    const answer = await issueCreditByHand(
        orderId,
        { reason: 'By hand', ...asked },
        callerContextAs('admin')
    );
    if (!answer.success) throw new Error('the note by hand was refused');
    await settleOutboxNudges();
    return answer.data;
};

/** One unit of a product, the way a note or a return names goods. */
const one = (productId: string) => [{ productId, quantity: 1 }];

/** Staff refund money with no goods named. */
const refund = async (orderId: string, amount?: string) => {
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
const returned = async (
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
    expect(sent).toBe('settled');
    await settleOutboxNudges();
};

/** A billing correction: the invoice is reissued without the lines already credited away. */
const corrected = async (orderId: string) => {
    await correctInvoice(orderId, 'event-1');
    await settleOutboxNudges();
};

/** A refund the settled list does not carry: its note is written from the input alone. */
const unsettledRefund = async (orderId: string, book: string, quantity: number, amount: string) => {
    await issueCreditNote({
        orderId,
        refundId: 'refund-gone',
        paymentId: 'payment-gone',
        amount,
        full: false,
        goods: { lines: [{ productId: book, quantity }], shipping: '0.00' }
    });
    await settleOutboxNudges();
};

/** The payloads of one event written so far, oldest first. */
const payloads = (name: string) =>
    outboxEventModel
        .find({ name })
        .sort({ _id: 1 })
        .lean()
        .then((rows) => rows.map(({ payload }) => payload));

/** The double-credit events written so far. */
const doubles = () => payloads('invoicing.credited_twice');

/** The short-credit events written so far. */
const shorts = () => payloads('invoicing.credit_note_short');

/** The order's notes, oldest first. */
const notesOf = (orderId: string) => invoicingRepository.findCreditNotesByOrderId(orderId);

describe('a refund after a credit note by hand', () => {
    it('says the book is credited twice, with both notes, and not that the note is short', async () => {
        const { orderId, book } = await paidOrder();
        const hand = await byHand(orderId, { goods: one(book) });

        await returned(orderId, one(book), '15.00');

        const [, fromRefund] = await notesOf(orderId);
        expect(await doubles()).toEqual([
            {
                orderId,
                currency: 'EUR',
                units: [{ title: expect.any(String), credited: 2, back: 1 }],
                notes: [
                    {
                        number: hand.number,
                        issuedAt: hand.issuedAt.toISOString(),
                        total: '15.00',
                        byHand: true,
                        reversible: false
                    },
                    {
                        number: fromRefund.number,
                        issuedAt: fromRefund.issuedAt.toISOString(),
                        total: '15.00',
                        byHand: false,
                        reversible: false
                    }
                ]
            }
        ]);
        expect(await shorts()).toEqual([]);
    });

    it('marks goodwill by hand reversible, when a refund of the same money names no goods', async () => {
        const { orderId } = await paidOrder();
        await byHand(orderId, { goodwillAmount: '20.00' });

        await refund(orderId, '20.00');

        expect(await doubles()).toEqual([
            expect.objectContaining({
                units: [],
                notes: [
                    expect.objectContaining({ byHand: true, reversible: true }),
                    expect.objectContaining({ byHand: false, reversible: false })
                ]
            })
        ]);
    });

    it('carries what the refund left uncovered, in place of the short event', async () => {
        const { orderId, lamp } = await paidOrder();
        await byHand(orderId, { goods: one(lamp) });

        await returned(orderId, one(lamp), '100.00');

        const [, fromRefund] = await notesOf(orderId);
        expect(fromRefund.grandTotal).toBe('60.00');
        expect(await doubles()).toEqual([
            expect.objectContaining({
                uncovered: '40.00',
                units: [{ title: expect.any(String), credited: 2, back: 1 }]
            })
        ]);
        expect(await shorts()).toEqual([]);
    });

    it('is silent for the refund that completes the payment', async () => {
        const { orderId, book } = await paidOrder();
        await byHand(orderId, { goods: one(book) });
        await refund(orderId, '100.00');
        expect(await doubles()).toHaveLength(1);

        await refund(orderId, '60.00');

        expect(await doubles()).toHaveLength(1);
        expect(await shorts()).toEqual([]);
        await expect(hasCreditLeft(orderId)).resolves.toBe(false);
    });

    it('is silent for a return that completes the payment, after one that did not', async () => {
        const { orderId, lamp, book } = await paidOrder();
        await byHand(orderId, { goods: one(book) });
        await returned(orderId, one(book), '15.00');

        await returned(orderId, [...one(lamp), { productId: book, quantity: 3 }], '145.00');

        expect(await doubles()).toHaveLength(1);
        expect(await shorts()).toEqual([]);
        const notes = await notesOf(orderId);
        expect(notes.at(-1)?.grandTotal).toBe('130.00');
    });

    it('says nothing when the whole payment is refunded at once', async () => {
        const { orderId, book } = await paidOrder();
        await byHand(orderId, { goods: one(book) });

        await refund(orderId);

        const notes = await notesOf(orderId);
        expect(notes.at(-1)?.grandTotal).toBe('145.00');
        expect(await doubles()).toEqual([]);
        expect(await shorts()).toEqual([]);
    });

    it('says nothing when a one-product order credited by hand is refunded in full', async () => {
        const { orderId, lamp } = await paidOrder('always', false);
        await byHand(orderId, { goods: one(lamp) });

        await refund(orderId);

        expect(await notesOf(orderId)).toHaveLength(1);
        expect(await doubles()).toEqual([]);
        expect(await shorts()).toEqual([]);
    });

    it('says which notes by hand can be reversed, when the refund of goods is short', async () => {
        const { orderId, book } = await paidOrder();
        const goodwill = await byHand(orderId, { goodwillAmount: '150.00' });

        await returned(orderId, one(book), '15.00');

        const [, fromRefund] = await notesOf(orderId);
        expect(fromRefund.grandTotal).toBe('10.00');
        expect(await shorts()).toEqual([
            expect.objectContaining({
                uncovered: '5.00',
                byHandNotes: [{ number: goodwill.number, total: '150.00', reversible: true }]
            })
        ]);
        expect(await doubles()).toEqual([]);
    });

    it('reports the short lamp refund, as the card has it', async () => {
        const { orderId, lamp } = await paidOrder('always', false);
        const goodwill = await byHand(orderId, { goodwillAmount: '30.00' });

        await returned(orderId, one(lamp), '80.00');

        const [, fromRefund] = await notesOf(orderId);
        expect(fromRefund.grandTotal).toBe('70.00');
        expect(await shorts()).toEqual([
            expect.objectContaining({
                uncovered: '10.00',
                byHandNotes: [{ number: goodwill.number, total: '30.00', reversible: true }]
            })
        ]);
    });

    it('marks nothing reversible past the payment, and reports the rest as short', async () => {
        const { orderId } = await paidOrder('always', false);
        await byHand(orderId, { goodwillAmount: '20.00' });
        await refund(orderId, '60.00');

        // A second refund past what was paid: only one made outside the shop can do that.
        await issueCreditNote({
            orderId,
            refundId: 'refund-outside',
            paymentId: 'payment-outside',
            amount: '50.00',
            full: false
        });
        await settleOutboxNudges();

        expect(await shorts()).toEqual([
            expect.objectContaining({
                uncovered: '30.00',
                byHandNotes: [{ number: expect.any(String), total: '20.00', reversible: false }]
            })
        ]);
        expect(await doubles()).toHaveLength(1);
    });

    it('writes one event when the same refund is delivered twice', async () => {
        const { orderId, book } = await paidOrder();
        await byHand(orderId, { goods: one(book) });
        await returned(orderId, one(book), '15.00');
        const [delivered] = await outboxEventModel.find({ name: 'payment.refunded' }).lean();

        // The outbox row the settlement wrote for this event name: its payload is that event's.
        const payload = delivered.payload as DomainEventMap['payment.refunded'];
        await emitDomainEvent('payment.refunded', payload, { eventId: 'again' });
        await settleOutboxNudges();

        expect(await doubles()).toHaveLength(1);
    });

    it('counts no unit back for a return closed with a replacement', async () => {
        const { orderId, book } = await paidOrder();
        await byHand(orderId, { goods: one(book) });

        await returned(orderId, one(book), '15.00', { status: 'closed', remedy: 'replace' });

        expect(await doubles()).toEqual([
            expect.objectContaining({
                units: [{ title: expect.any(String), credited: 2, back: 0 }]
            })
        ]);
    });

    it('behaves the same on a sale record', async () => {
        const { orderId, book } = await paidOrder('never');
        await byHand(orderId, { goods: one(book) });

        await returned(orderId, one(book), '15.00');

        const notes = await notesOf(orderId);
        expect(notes.map(({ kind }) => kind)).toEqual(['credit_record', 'credit_record']);
        expect(await doubles()).toHaveLength(1);
        expect(await shorts()).toEqual([]);
    });

    it('counts the units the refund names, when a correction left its note money only', async () => {
        const { orderId, lamp } = await paidOrder();
        const hand = await byHand(orderId, { goods: one(lamp) });
        await corrected(orderId);

        await returned(orderId, one(lamp), '100.00');

        const [{ title }] = goodsOf(hand);
        expect(await doubles()).toEqual([
            expect.objectContaining({
                uncovered: '40.00',
                units: [{ title, credited: 2, back: 1 }],
                notes: [
                    expect.objectContaining({
                        total: '100.00',
                        byHand: true,
                        reversible: false
                    }),
                    expect.objectContaining({ total: '60.00', byHand: false })
                ]
            })
        ]);
        expect(await shorts()).toEqual([]);
    });

    it('opens after a correction even when the money-only note covers the refund', async () => {
        const { orderId, lamp } = await paidOrder();
        await byHand(orderId, { goods: one(lamp) });
        await corrected(orderId);

        await returned(orderId, one(lamp), '50.00');

        const [event] = await doubles();
        expect(await doubles()).toHaveLength(1);
        expect(event).toMatchObject({ units: [{ credited: 2, back: 1 }] });
        expect(event).not.toHaveProperty('uncovered');
        expect(await shorts()).toEqual([]);
    });

    it('keeps the units of the earlier refunds whose notes hold money only', async () => {
        const { orderId, book } = await paidOrder();
        await byHand(orderId, { goods: [{ productId: book, quantity: 4 }] });
        await corrected(orderId);

        await returned(orderId, one(book), '15.00');
        await returned(orderId, one(book), '15.00');

        const [first, second] = (await doubles()) as DomainEventMap['invoicing.credited_twice'][];
        expect(first.units).toEqual([expect.objectContaining({ credited: 5, back: 1 })]);
        expect(first.notes).toHaveLength(2);
        expect(second.units).toEqual([expect.objectContaining({ credited: 6, back: 2 })]);
        expect(second.notes).toHaveLength(3);
    });

    it('stays silent when the units back cover a refund the invoice has no line for', async () => {
        const { orderId, book } = await paidOrder();
        await unsettledRefund(orderId, book, 2, '30.00');
        await byHand(orderId, { goods: [{ productId: book, quantity: 2 }] });
        await corrected(orderId);
        await insertSettledReturn({ orderId, lines: [{ productId: book, quantity: 2 }] });

        await returned(orderId, [{ productId: book, quantity: 2 }], '30.00');

        expect(await doubles()).toEqual([]);
        expect(await shorts()).toEqual([]);
    });

    it('stays silent for a refund of goods no note by hand names', async () => {
        const { orderId, lamp, book } = await paidOrder();
        await byHand(orderId, { goods: one(lamp) });

        await returned(orderId, one(book), '15.00');

        expect(await doubles()).toEqual([]);
        expect(await shorts()).toEqual([]);
    });

    it('leaves out a note whose refund is not settled', async () => {
        const { orderId, book } = await paidOrder();
        const hand = await byHand(orderId, { goods: one(book) });
        await unsettledRefund(orderId, book, 1, '15.00');
        expect(await doubles()).toHaveLength(1);

        await returned(orderId, one(book), '15.00');

        const events = (await doubles()) as DomainEventMap['invoicing.credited_twice'][];
        const notes = await notesOf(orderId);
        expect(events.at(-1)?.notes.map(({ number }) => number)).toEqual([
            hand.number,
            notes.at(-1)?.number
        ]);
    });

    it('lists no reversed note on a short refund', async () => {
        const { orderId, lamp } = await paidOrder('always', false);
        const reversed = await byHand(orderId, { goodwillAmount: '20.00' });
        const answer = await reverseCreditNote(
            orderId,
            String(reversed._id),
            callerContextAs('admin')
        );
        expect(answer.success).toBe(true);
        const goodwill = await byHand(orderId, { goodwillAmount: '30.00' });

        await returned(orderId, one(lamp), '80.00');

        expect(await shorts()).toEqual([
            expect.objectContaining({
                uncovered: '10.00',
                byHandNotes: [{ number: goodwill.number, total: '30.00', reversible: true }]
            })
        ]);
    });

    it('lists no note of a replaced invoice on a short refund', async () => {
        const { orderId } = await paidOrder('always', false);
        await byHand(orderId, { goodwillAmount: '30.00' });
        await corrected(orderId);

        await refund(orderId, '80.00');

        expect(await shorts()).toEqual([
            expect.objectContaining({ uncovered: '10.00', byHandNotes: [] })
        ]);
        expect(await doubles()).toEqual([]);
    });

    it('does not count a note by hand that was reversed', async () => {
        const { orderId } = await paidOrder();
        const goodwill = await byHand(orderId, { goodwillAmount: '20.00' });
        const reversed = await reverseCreditNote(
            orderId,
            String(goodwill._id),
            callerContextAs('admin')
        );
        expect(reversed.success).toBe(true);

        await refund(orderId, '20.00');

        expect(await doubles()).toEqual([]);
        expect(await shorts()).toEqual([]);
    });
});
