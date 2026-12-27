/**
 * @module
 * Staff correcting the buyer on an invoiced order, end to end: `orders` writes the address and
 * announces it, `invoicing` cancels the live invoice with a credit note and issues a new one. Reached
 * through `orderService.correctBillingAddress` and the real `module.ts` subscription, never by
 * calling the listener's own function, so this also proves the event wiring. The one exception is
 * the redelivery test, which calls the listener's function twice with one event id.
 *
 * @see docs/modules/invoicing.md#correcting-the-buyer
 */

import { setupTestDb } from '@tests/setup-test-db';
import { registerModules } from '@kernel/registry';
import { resetDomainEvents } from '@kernel/events';
import { outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import usersModule from '@modules/users/module';
import productsModule from '@modules/products/module';
import inventoryModule from '@modules/inventory/module';
import ordersModule from '@modules/orders/module';
import invoicingModule from '@modules/invoicing/module';
import { markPaid } from '@modules/orders/friends/payments';
import { orderService } from '@modules/orders';
import { createProduct } from '@modules/products/tests/factories';
import { createUser } from '@modules/users/tests/factories';
import { createOrder, timelineOf, toOrderItem } from '@modules/orders/tests/factories';
import { asSuccess } from '@tests/response';
import { callerContextAs } from '@tests/callers';
import { eventually } from '@tests/eventually';
import { creditNoteNumberCounterModel, invoiceNumberCounterModel } from '../../model';
import type { CreditNoteDocument, InvoiceDocument } from '../../model';
import { decryptInvoiceParty } from '../../pii';
import { invoicingRepository } from '../../repository';
import { invoicingService } from '../../services';
import { correctInvoice } from '../../services/correct-invoice';
import { issueCreditByHand } from '../../services/credit-by-hand';
import { reverseCreditNote } from '../../services/reverse-credit-note';
import { collectPersonalData } from '../../services/personal-data';
import { issueCreditNote, waitForInvoice, buyer } from '../factories';
import { seedStartingRates, seedStartingRules } from '@modules/tax-rules/tests/factories';
import { seedInvoicingSetting } from '@modules/invoicing/tests/factories';

setupTestDb();
beforeEach(seedInvoicingSetting);
beforeEach(seedStartingRates);

beforeEach(() => {
    registerModules([usersModule, productsModule, inventoryModule, ordersModule, invoicingModule]);
});

afterEach(() => resetDomainEvents());

/** What the order was invoiced to at checkout. */
const BEFORE = {
    fullName: 'Mario Rossi',
    street: 'Via Roma 1',
    city: 'Milano',
    zip: '20100',
    country: 'IT'
};

/** The company the buyer then asked for, with its VAT number. */
const AFTER = { ...BEFORE, fullName: 'Rossi Srl', vatNumber: 'IT01234567890' };

/** A paid, invoiced order of one 25.00 line, billed to {@link BEFORE}. */
const paidAndInvoiced = async () => {
    const user = await createUser();
    const product = await createProduct({ price: '25.00' });
    const order = await createOrder(user, [toOrderItem(product, 1)], { billingAddress: BEFORE });
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    return { orderId, userId: user.id, invoice: await waitForInvoice(orderId) };
};

/** Staff correcting the order's billing address, through the real door. */
const correct = (orderId: string, address: typeof AFTER | typeof BEFORE = AFTER) =>
    orderService.correctBillingAddress(orderId, address, callerContextAs('admin'));

/** The order's credit notes, once it has `count` of them. */
const waitForNotes = async (orderId: string, count: number): Promise<CreditNoteDocument[]> => {
    await eventually(() =>
        invoicingRepository.findCreditNotesByOrderId(orderId).then((notes) => notes.length >= count)
    );
    return invoicingRepository.findCreditNotesByOrderId(orderId);
};

/** The buyer block of an invoice, decrypted. */
const buyerOf = (invoice: InvoiceDocument) =>
    decryptInvoiceParty(invoice.billingAddress!, 'invoice', invoice._id);

/** Both numbering counters' running sequence. */
const counters = () =>
    Promise.all([
        invoiceNumberCounterModel.findOne().lean(),
        creditNoteNumberCounterModel.findOne().lean()
    ]).then(([invoices, creditNotes]) => ({
        invoices: invoices?.seq,
        creditNotes: creditNotes?.seq
    }));

describe('correcting the buyer of an invoiced order', () => {
    it("exports the cancelled invoice, the credit note and the reissued invoice in the buyer's data export", async () => {
        const { orderId, userId, invoice } = await paidAndInvoiced();
        await correct(orderId);
        const [note] = await waitForNotes(orderId, 1);
        await settleOutboxNudges();
        const [, current] = await invoicingRepository.findInvoicesByOrderId(orderId);

        const exported = await collectPersonalData(userId);

        // Every invoice was issued to this buyer, the corrected one included.
        expect(exported.invoices.map(({ number }) => number).toSorted()).toEqual(
            [invoice.number, current.number].toSorted()
        );
        expect(exported.creditNotes).toEqual([
            expect.objectContaining({ orderId, number: note.number, grandTotal: '25.00' })
        ]);
    });

    it('cancels the invoice with a refund-less credit note and reissues it to the corrected buyer', async () => {
        const { orderId, invoice } = await paidAndInvoiced();

        await correct(orderId);
        const [note] = await waitForNotes(orderId, 1);
        await settleOutboxNudges();

        expect(note.reason).toBe('correction');
        expect(note.refundId).toBeUndefined();
        expect(String(note.invoiceId)).toBe(String(invoice._id));
        expect(note.grandTotal).toBe('25.00');
        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(String(live?._id)).not.toBe(String(invoice._id));
        expect(live?.grandTotal).toBe('25.00');
        expect(buyerOf(live!)).toMatchObject({ fullName: 'Rossi Srl', vatNumber: 'IT01234567890' });
        const [old, current] = await invoicingRepository.findInvoicesByOrderId(orderId);
        expect(old.status).toBe('corrected');
        expect(current.status).toBe('issued');
        // The credit note reproduces what it cancels: the OLD buyer.
        expect(decryptInvoiceParty(note.billingAddress!, 'credit-note', note._id).fullName).toBe(
            'Mario Rossi'
        );
        const timeline = await timelineOf(orderId);
        const types = timeline.map((entry) => entry.type);
        expect(types).toEqual(expect.arrayContaining(['billing_corrected', 'invoice_corrected']));
    });

    it('credits only what is still invoiced after a partial refund, and says where the remainder comes from', async () => {
        const { orderId, invoice } = await paidAndInvoiced();
        const refund = await issueCreditNote({
            orderId,
            refundId: 'refund-1',
            paymentId: 'payment-1',
            amount: '5.00',
            full: false
        });

        await correct(orderId);
        const notes = await waitForNotes(orderId, 2);
        const correction = notes.find((note) => note.reason === 'correction')!;
        await settleOutboxNudges();

        expect(correction.grandTotal).toBe('20.00');
        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(live?.grandTotal).toBe('20.00');
        // Art. 226(6): the adjustment line names the invoice and the credit notes it is the remainder of.
        const adjustment = live?.lines.find((line) => line.quantity < 0);
        expect(adjustment?.title).toContain(invoice.number);
        expect(adjustment?.title).toContain(refund!.number);
    });

    it('cancels the whole invoice when a goodwill note was reversed: the debit note puts back what the note took off', async () => {
        const { orderId } = await paidAndInvoiced();
        const admin = callerContextAs('admin');
        const goodwill = await issueCreditByHand(
            orderId,
            { reason: 'Late parcel', goodwillAmount: '5.00' },
            admin
        );
        if (!goodwill.success) throw new Error('the goodwill note was refused');
        await reverseCreditNote(orderId, String(goodwill.data._id), admin);

        await correct(orderId);
        const notes = await waitForNotes(orderId, 2);
        const correction = notes.find((note) => note.reason === 'correction')!;
        await settleOutboxNudges();

        expect(correction.grandTotal).toBe('25.00');
        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(live?.grandTotal).toBe('25.00');
        expect(live?.lines.some((line) => line.quantity < 0)).toBe(false);
    });

    it('credits a later refund against the live invoice', async () => {
        const { orderId } = await paidAndInvoiced();
        await correct(orderId);
        await waitForNotes(orderId, 1);
        await settleOutboxNudges();
        const live = await invoicingService.findInvoiceForOrder(orderId);

        const note = await issueCreditNote({
            orderId,
            refundId: 'refund-after',
            paymentId: 'payment-1',
            amount: '25.00',
            full: true
        });

        expect(String(note?.invoiceId)).toBe(String(live?._id));
        expect(note?.reason).toBe('refund');
    });

    it('issues nothing for an order with no invoice yet, and the future invoice carries the corrected buyer', async () => {
        const user = await createUser();
        const product = await createProduct({ price: '25.00' });
        const order = await createOrder(user, [toOrderItem(product, 1)], {
            billingAddress: BEFORE
        });
        const orderId = String(order._id);

        await correct(orderId);
        await settleOutboxNudges();
        expect(await invoicingRepository.findInvoicesByOrderId(orderId)).toHaveLength(0);

        await markPaid(orderId, undefined, new Date());
        const invoice = await waitForInvoice(orderId);

        expect(buyerOf(invoice)).toMatchObject({
            fullName: 'Rossi Srl',
            vatNumber: 'IT01234567890'
        });
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('cancels and reissues once per correction, leaving only the last invoice live', async () => {
        const { orderId } = await paidAndInvoiced();

        await correct(orderId);
        await waitForNotes(orderId, 1);
        await settleOutboxNudges();
        await correct(orderId, { ...AFTER, fullName: 'Rossi Holding Srl' });
        const notes = await waitForNotes(orderId, 2);
        await settleOutboxNudges();

        expect(notes.map((note) => note.reason)).toEqual(['correction', 'correction']);
        const invoices = await invoicingRepository.findInvoicesByOrderId(orderId);
        expect(invoices.map((invoice) => invoice.status)).toEqual([
            'corrected',
            'corrected',
            'issued'
        ]);
        expect(buyerOf(invoices[2]).fullName).toBe('Rossi Holding Srl');
    });

    it('survives a repeated paid event: the live invoice is returned, none is added', async () => {
        const { orderId } = await paidAndInvoiced();
        await correct(orderId);
        await waitForNotes(orderId, 1);
        await settleOutboxNudges();
        const live = await invoicingService.findInvoiceForOrder(orderId);
        const order = await orderService.getById(orderId);

        const again = await invoicingService.issueInvoice(order!);

        expect(String(again?._id)).toBe(String(live?._id));
        expect(await invoicingRepository.findInvoicesByOrderId(orderId)).toHaveLength(2);
    });

    it('issues nothing and burns no number when the same correction event is delivered again', async () => {
        const { orderId } = await paidAndInvoiced();
        await orderService.correctBillingAddress(orderId, AFTER, callerContextAs('admin'));
        await settleOutboxNudges();
        const [first] = await waitForNotes(orderId, 1);
        const before = await counters();

        // The key is the outbox row's own id, not something the listener makes up: a random one would never repeat.
        const row = await outboxEventModel.findOne({ name: 'order.billing_corrected' }).lean();
        expect(first.correctionKey).toBe(String(row?._id));

        const again = await correctInvoice(orderId, String(first.correctionKey));

        expect(String(again?._id)).toBe(String(first._id));
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(1);
        expect(await invoicingRepository.findInvoicesByOrderId(orderId)).toHaveLength(2);
        expect(await counters()).toEqual(before);
    });

    it('lets one of two corrections racing on one invoice through and turns the other away', async () => {
        const { orderId } = await paidAndInvoiced();

        const outcomes = await Promise.allSettled([
            correctInvoice(orderId, 'event-a'),
            correctInvoice(orderId, 'event-b')
        ]);

        // The loser is retried against the cancelled invoice and throws, so the outbox runs it again.
        expect(outcomes.filter(({ status }) => status === 'rejected')).toHaveLength(1);
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes.filter((note) => note.reason === 'correction')).toHaveLength(1);
        expect(await invoicingRepository.findInvoicesByOrderId(orderId)).toHaveLength(2);
    });

    it('credits the refund that settled while the correction was running, so the same money is never credited twice', async () => {
        const { orderId } = await paidAndInvoiced();
        const real = invoicingRepository.findCreditNotesByInvoiceId;
        let raced = false;
        // The correction reads what is credited, THEN a refund settles; the correction's write conflicts and runs again.
        const spy = jest
            .spyOn(invoicingRepository, 'findCreditNotesByInvoiceId')
            .mockImplementation(async (invoiceId, session) => {
                const notes = await real(invoiceId, session);
                if (!raced) {
                    raced = true;
                    await issueCreditNote({
                        orderId,
                        refundId: 'refund-race',
                        paymentId: 'payment-1',
                        amount: '5.00',
                        full: false
                    });
                }
                return notes;
            });

        await correctInvoice(orderId, 'event-race');
        spy.mockRestore();

        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        const correction = notes.find((note) => note.reason === 'correction');
        expect(notes).toHaveLength(2);
        expect(correction?.grandTotal).toBe('20.00');
        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(live?.grandTotal).toBe('20.00');
    });

    it('turns a refund away from an invoice a correction cancelled meanwhile, so the outbox retries it against the new one', async () => {
        const { orderId } = await paidAndInvoiced();
        const stale = await invoicingService.findInvoiceForOrder(orderId);
        await correct(orderId);
        await waitForNotes(orderId, 1);
        await settleOutboxNudges();
        // The refund's first read, before its transaction, still shows the cancelled invoice.
        const spy = jest
            .spyOn(invoicingRepository, 'findInvoiceByOrderId')
            .mockResolvedValueOnce(stale);

        await expect(
            issueCreditNote({
                orderId,
                refundId: 'refund-late',
                paymentId: 'payment-1',
                amount: '5.00',
                full: false
            })
        ).rejects.toThrow('no longer the live invoice');
        spy.mockRestore();

        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes.map((note) => note.reason)).toEqual(['correction']);
        // The retry, as the outbox runs it, credits the live invoice.
        const retried = await issueCreditNote({
            orderId,
            refundId: 'refund-late',
            paymentId: 'payment-1',
            amount: '5.00',
            full: false
        });
        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(String(retried?.invoiceId)).toBe(String(live?._id));
    });

    it('does nothing for a repeat of the same correction: no second credit note, no number burned', async () => {
        const { orderId } = await paidAndInvoiced();
        await correct(orderId);
        await waitForNotes(orderId, 1);
        await settleOutboxNudges();
        const before = await counters();

        await correct(orderId);
        await settleOutboxNudges();

        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(1);
        expect(await invoicingRepository.findInvoicesByOrderId(orderId)).toHaveLength(2);
        expect(await counters()).toEqual(before);
    });

    it('issues nothing when the invoice is already fully credited, though the address still changes', async () => {
        const { orderId } = await paidAndInvoiced();
        await issueCreditNote({
            orderId,
            refundId: 'refund-all',
            paymentId: 'payment-1',
            amount: '25.00',
            full: true
        });

        await correct(orderId);
        await settleOutboxNudges();

        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes.map((note) => note.reason)).toEqual(['refund']);
        expect(await invoicingRepository.findInvoicesByOrderId(orderId)).toHaveLength(1);
        const order = await orderService.getById(orderId);
        expect(orderService.billingAddressOf(order!)).toMatchObject({ fullName: 'Rossi Srl' });
    });

    it('gives a walk-in order that had no billing address one, and prints it on the reissue', async () => {
        const product = await createProduct({ price: '10.00' });
        const placed = await orderService.create(
            undefined,
            'counter@example.com',
            [{ productId: String(product._id), quantity: 1 }],
            callerContextAs('admin')
        );
        const orderId = String(asSuccess(placed).data._id);
        await markPaid(orderId, undefined, new Date());
        const invoice = await waitForInvoice(orderId);
        expect(invoice.billingAddress).toBeUndefined();

        await correct(orderId);
        const [note] = await waitForNotes(orderId, 1);
        await settleOutboxNudges();

        expect(note.billingAddress).toBeUndefined();
        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(buyerOf(live!)).toMatchObject({ fullName: 'Rossi Srl' });
    });
});

/** The `invoicing.invoice_reissued_adjusted` payloads written so far. */
const adjustedEvents = () =>
    outboxEventModel
        .find({ name: 'invoicing.invoice_reissued_adjusted' })
        .lean()
        .then((rows) => rows.map(({ payload }) => payload));

/** A paid and invoiced order of `lines` (price, quantity, class), billed to {@link BEFORE}. */
const invoicedLines = async (
    lines: { price: string; quantity: number; taxClass?: 'standard' | 'reduced' }[],
    extras: Parameters<typeof createOrder>[2] = {}
) => {
    const user = await buyer();
    const products = await Promise.all(
        lines.map(({ price, taxClass }) =>
            createProduct({ price, ...(taxClass ? { taxClass } : {}) })
        )
    );
    const order = await createOrder(
        user,
        products.map((product, index) => toOrderItem(product, lines[index].quantity)),
        { billingAddress: BEFORE, ...extras }
    );
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    return {
        orderId,
        invoice: await waitForInvoice(orderId),
        productIds: products.map((product) => String(product._id))
    };
};

/** One credit note of `amount`, for the goods given or as goodwill. */
const credit = (
    orderId: string,
    amount: string,
    goods?: { productId: string; quantity: number }[],
    shipping = '0.00'
) =>
    issueCreditNote({
        orderId,
        refundId: `refund-${String(Math.random())}`,
        paymentId: 'payment-1',
        amount,
        full: false,
        ...(goods ? { goods: { lines: goods, shipping } } : {})
    });

/** The live invoice's per-row gross, as `category:rate` → gross. */
const rowsOf = (invoice: InvoiceDocument) =>
    Object.fromEntries(
        invoice.taxSummary.map((row) => [`${row.category}:${String(row.rate)}`, row.grossAmount])
    );

describe('the reissue shows the products again', () => {
    it('copies each product, its price and its units, when nothing was credited', async () => {
        const { orderId, invoice } = await invoicedLines([
            { price: '30.00', quantity: 2, taxClass: 'standard' },
            { price: '11.00', quantity: 1, taxClass: 'reduced' }
        ]);

        await correct(orderId);
        await waitForNotes(orderId, 1);
        await settleOutboxNudges();

        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(live?.lines.map((line) => [line.title, line.quantity, line.unitPrice])).toEqual(
            invoice.lines.map((line) => [line.title, line.quantity, line.unitPrice])
        );
        expect(String(live?.replacesInvoiceId)).toBe(String(invoice._id));
        expect(await adjustedEvents()).toEqual([]);
    });

    it('drops the units that came back and keeps every row equal to what is left', async () => {
        const { orderId, invoice, productIds } = await invoicedLines([
            { price: '40.00', quantity: 2, taxClass: 'standard' },
            { price: '11.00', quantity: 1, taxClass: 'reduced' }
        ]);
        await credit(orderId, '40.00', [{ productId: productIds[0], quantity: 1 }]);

        await correct(orderId);
        await waitForNotes(orderId, 2);
        await settleOutboxNudges();

        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(live?.lines.map((line) => [line.title, line.quantity])).toEqual(
            expect.arrayContaining([[invoice.lines[0].title, 1]])
        );
        expect(rowsOf(live!)).toEqual({ 'S:0.22': '40.00', 'S:0.1': '11.00' });
        expect(await adjustedEvents()).toEqual([]);
    });

    it('nets a goodwill refund with one negative adjustment line per row, and tells staff', async () => {
        const { orderId } = await invoicedLines([
            { price: '100.00', quantity: 1, taxClass: 'standard' },
            { price: '100.00', quantity: 1, taxClass: 'reduced' }
        ]);
        await credit(orderId, '50.00');

        await correct(orderId);
        await waitForNotes(orderId, 2);
        await settleOutboxNudges();

        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(rowsOf(live!)).toEqual({ 'S:0.22': '75.00', 'S:0.1': '75.00' });
        const adjustments = live?.lines.filter((line) => line.quantity < 0);
        expect(adjustments).toHaveLength(2);
        // BR-27: the price stays positive, the quantity carries the sign.
        expect(adjustments?.every((line) => Number(line.unitPrice) > 0)).toBe(true);
        const [event] = await adjustedEvents();
        expect(event).toMatchObject({ orderId, invoiceId: String(live?._id), currency: 'EUR' });
    });

    it('leaves off a returned book even when all of its money had moved to another rate', async () => {
        const { orderId, productIds } = await invoicedLines([
            { price: '100.00', quantity: 1, taxClass: 'standard' },
            { price: '15.00', quantity: 4, taxClass: 'reduced' }
        ]);
        await credit(orderId, '40.00');
        await credit(orderId, '45.00', [{ productId: productIds[1], quantity: 3 }]);
        await credit(orderId, '15.00', [{ productId: productIds[1], quantity: 1 }]);

        await correct(orderId);
        await waitForNotes(orderId, 4);
        await settleOutboxNudges();

        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(live?.lines.map((line) => [line.quantity, line.unitPrice, line.taxRate])).toEqual([
            [1, '100.00', 0.22],
            [-1, '40.00', 0.22]
        ]);
        expect(live?.grandTotal).toBe('60.00');
        expect(await adjustedEvents()).toEqual([
            expect.objectContaining({
                adjustments: [{ category: 'S', rate: 0.22, amount: '-40.00' }]
            })
        ]);
    });

    it('keeps the delivery each rate was issued with, minus what a note took back', async () => {
        const { orderId } = await invoicedLines(
            [
                { price: '50.00', quantity: 1, taxClass: 'standard' },
                { price: '50.00', quantity: 1, taxClass: 'reduced' }
            ],
            { shippingCost: '10.00' }
        );
        const before = (await invoicingRepository.findInvoiceByOrderId(orderId))!.shippingByRate;

        await correct(orderId);
        await waitForNotes(orderId, 1);
        await settleOutboxNudges();

        const live = await invoicingService.findInvoiceForOrder(orderId);
        expect(live?.shippingByRate.map((row) => [row.rate, row.grossAmount])).toEqual(
            before.map((row) => [row.rate, row.grossAmount])
        );
    });

    it('takes a note’s delivery off the reissue, row by row', async () => {
        const { orderId, productIds } = await invoicedLines(
            [
                { price: '50.00', quantity: 1, taxClass: 'standard' },
                { price: '50.00', quantity: 1, taxClass: 'reduced' }
            ],
            { shippingCost: '10.00' }
        );
        const before = (await invoicingRepository.findInvoiceByOrderId(orderId))!.shippingByRate;
        const note = await credit(
            orderId,
            '60.00',
            [{ productId: productIds[0], quantity: 1 }],
            '10.00'
        );
        const taken = note?.shippingByRate ?? [];
        expect(taken.length).toBeGreaterThan(0);

        await correct(orderId);
        await waitForNotes(orderId, 2);
        await settleOutboxNudges();

        const live = await invoicingService.findInvoiceForOrder(orderId);
        const left = (rows: readonly { category: string; rate: number; grossAmount: string }[]) =>
            Object.fromEntries(
                rows.map((row) => [`${row.category}:${String(row.rate)}`, row.grossAmount])
            );
        const expected = Object.fromEntries(
            before.map((row) => {
                const gone = taken.find((t) => t.category === row.category && t.rate === row.rate);
                return [
                    `${row.category}:${String(row.rate)}`,
                    (Number(row.grossAmount) - Number(gone?.grossAmount ?? 0)).toFixed(2)
                ];
            })
        );
        // Rows with nothing of the delivery left are not carried at all.
        expect(left(live?.shippingByRate ?? [])).toEqual(
            Object.fromEntries(Object.entries(expected).filter(([, gross]) => Number(gross) > 0))
        );
    });

    it('issues nothing when the invoice is fully credited', async () => {
        const { orderId } = await invoicedLines([{ price: '25.00', quantity: 1 }]);
        await issueCreditNote({
            orderId,
            refundId: 'refund-all',
            paymentId: 'payment-1',
            amount: '25.00',
            full: true
        });

        await correct(orderId);
        await settleOutboxNudges();

        expect(await invoicingRepository.findInvoicesByOrderId(orderId)).toHaveLength(1);
    });
});

/** An invoice of one exempt 100.00 line billed to `country`. */
const exemptInvoice = async (country: string) => {
    const user = await buyer();
    const course = await createProduct({
        price: '100.00',
        taxClass: 'zero',
        vatCategory: 'E',
        vatExemptionReason: 'art_10'
    });
    const order = await createOrder(user, [toOrderItem(course, 1)], {
        billingAddress: { ...BEFORE, country }
    });
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    await waitForInvoice(orderId);
    return orderId;
};

describe('the reissue’s stamp and its outside-SdI warning', () => {
    beforeEach(seedStartingRules);

    it('stamps the new invoice by the stamp rule, and writes stamp_outside_sdi for a buyer outside Italy under pdf', async () => {
        const abroad = await exemptInvoice('DE');
        const home = await exemptInvoice('IT');

        await correct(abroad, { ...BEFORE, country: 'DE', fullName: 'Hans' });
        await correct(home, { ...BEFORE, fullName: 'Rossi Srl' });
        await waitForNotes(abroad, 1);
        await waitForNotes(home, 1);
        await settleOutboxNudges();

        const abroadLive = await invoicingService.findInvoiceForOrder(abroad);
        const homeLive = await invoicingService.findInvoiceForOrder(home);
        expect(abroadLive?.stampDuty?.amount).toBe('2.00');
        expect(homeLive?.stampDuty?.amount).toBe('2.00');
        const rows = await outboxEventModel
            .find({ name: 'invoicing.stamp_outside_sdi', 'payload.documentKind': 'invoice' })
            .lean();
        expect(rows.map((row) => (row.payload as { documentId: string }).documentId)).toContain(
            String(abroadLive?._id)
        );
        expect(rows.map((row) => (row.payload as { documentId: string }).documentId)).not.toContain(
            String(homeLive?._id)
        );
    });
});
