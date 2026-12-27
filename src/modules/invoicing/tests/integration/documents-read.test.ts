/**
 * @module
 * `GET /orders/{id}/documents` and `/{documentId}` — the staff read of every fiscal document of an
 * order: invoices, credit notes, debit notes, sale, credit and debit records, in the order they were
 * issued. A credit note's row says why it was issued, what it took back, whether it was reversed
 * and whether staff may reverse it.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs } from '@tests/http';
import { MISSING_ID } from '@tests/ids';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { seedStartingRates, seedStartingRules } from '@modules/tax-rules/tests/factories';
import { invoicingRepository } from '../../repository';
import { correctInvoice } from '../../services/correct-invoice';
import {
    buyer,
    byHand,
    corrected,
    issueCreditNote,
    one,
    paidOrder,
    paidOrderOf,
    refund,
    returned,
    seedInvoicingSetting,
    waitForInvoice
} from '../factories';
import { loseChargeback } from '@modules/payments/tests/factories';

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedInvoicingSetting);

/** A paid, invoiced order (or sale record) of two lamps at €25.00. */
const invoicedOrder = async () => {
    const user = await buyer();
    const lamp = await createProduct({ price: '25.00' });
    const order = await createOrder(user, [toOrderItem(lamp, 2)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    const invoice = await waitForInvoice(orderId);
    return { orderId, invoice, lampId: String(lamp._id) };
};

/** `invoicedOrder` with one partial credit note: a refund that names no goods. */
const invoicedWithNote = async () => {
    const order = await invoicedOrder();
    await issueCreditNote({
        orderId: order.orderId,
        refundId: 'refund-1',
        paymentId: 'payment-1',
        amount: '10.00',
        full: false
    });
    return order;
};

/** A paid, invoiced order of one lamp at €100.00 (`standard`) and `books` books (`reduced`). */
const invoicedTwoRates = async (bookPrice: string, books: number) => {
    const user = await buyer();
    const lamp = await createProduct({ price: '100.00', taxClass: 'standard' });
    const book = await createProduct({ price: bookPrice, taxClass: 'reduced' });
    const order = await createOrder(user, [toOrderItem(lamp, 1), toOrderItem(book, books)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    await waitForInvoice(orderId);
    return { orderId, lampId: String(lamp._id), bookId: String(book._id) };
};

/** The order's documents as staff list them. */
const documentsOf = (orderId: string, bearer: string) =>
    api()
        .get(`/orders/${orderId}/documents`)
        .set('Authorization', bearer)
        .then((response) => response.body.items as Record<string, unknown>[]);

/** Staff's own credit note, through the route; its id. */
const creditByHand = (orderId: string, bearer: string, body: object) =>
    api()
        .post(`/orders/${orderId}/credit-notes`)
        .set('Authorization', bearer)
        .send(body)
        .then((response) => {
            expect(response.status).toBe(201);
            return String(response.body.id);
        });

/** Cancel a credit note with its debit note, through the route. */
const reverse = (orderId: string, creditNoteId: string, bearer: string) =>
    api()
        .post(`/orders/${orderId}/credit-notes/${creditNoteId}/reverse`)
        .set('Authorization', bearer)
        .then((response) => {
            expect(response.status).toBe(201);
        });

/** What a row says of the document's place in the order's credits. */
const factsOf = (row: Record<string, unknown>) => [
    row.kind,
    row.reason,
    row.reversible,
    row.goods,
    row.reversed
];

describe('GET /orders/{id}/documents', () => {
    it('lists the invoice and its credit note, oldest first, the same notes as the credit-notes list', async () => {
        const { orderId, invoice } = await invoicedWithNote();
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .get(`/orders/${orderId}/documents`)
            .set('Authorization', bearer);
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);

        expect(response.status).toBe(200);
        expect(response.body.items.map((row: { kind: string }) => row.kind)).toEqual([
            'invoice',
            'credit_note'
        ]);
        expect(response.body.items[0].id).toBe(String(invoice._id));
        expect(response.body.items[1].id).toBe(String(notes[0]._id));
    });

    it('says why each credit note was issued and whether it can be reversed, and lists the debit note after a reversal', async () => {
        const { orderId } = await invoicedWithNote();
        const { bearer } = await authenticateAs('admin');
        const goodwill = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Late parcel', goodwillAmount: '5.00' });

        const before = await documentsOf(orderId, bearer);
        await reverse(orderId, String(goodwill.body.id), bearer);
        const after = await documentsOf(orderId, bearer);

        // The refund-backed note is never reversible; the goodwill one is, until it is reversed.
        expect(before.map((row) => factsOf(row))).toEqual([
            ['invoice', undefined, false, undefined, undefined],
            ['credit_note', 'refund', false, [], false],
            ['credit_note', 'goodwill', true, [], false]
        ]);
        expect(after.map((row) => factsOf(row))).toEqual([
            ['invoice', undefined, false, undefined, undefined],
            ['credit_note', 'refund', false, [], false],
            ['credit_note', 'goodwill', false, [], true],
            ['debit_note', undefined, false, undefined, undefined]
        ]);
        expect(after[3]).not.toHaveProperty('goods');
        expect(after[3]).not.toHaveProperty('reversed');
    });

    it('names the products a note for returned goods took back, and nothing on the invoice', async () => {
        const { orderId, invoice, lampId } = await invoicedWithNote();
        const { bearer } = await authenticateAs('admin');
        await creditByHand(orderId, bearer, {
            reason: 'Came back',
            goods: [{ productId: lampId, quantity: 1 }]
        });

        const [invoiceRow, refund, byHand] = await documentsOf(orderId, bearer);

        expect(byHand).toMatchObject({
            reason: 'return',
            goods: [{ productId: lampId, title: invoice.lines[0].title, units: 1 }],
            reversed: false
        });
        expect(refund).toMatchObject({ reason: 'refund', goods: [], reversed: false });
        expect(invoiceRow).not.toHaveProperty('goods');
        expect(invoiceRow).not.toHaveProperty('reversed');
    });

    it('names the products a refund of part of the payment paid back', async () => {
        const { orderId, invoice, lampId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        await issueCreditNote({
            orderId,
            refundId: 'refund-1',
            paymentId: 'payment-1',
            amount: '25.00',
            full: false,
            goods: { lines: [{ productId: lampId, quantity: 1 }], shipping: '0.00' }
        });

        const rows = await documentsOf(orderId, bearer);

        expect(rows[1]).toMatchObject({
            reason: 'refund',
            goods: [{ productId: lampId, title: invoice.lines[0].title, units: 1 }],
            reversed: false
        });
    });

    it('counts the units a cut line took back, not its quantity, and the moved money not at all', async () => {
        const { orderId, bookId } = await invoicedTwoRates('50.00', 2);
        const { bearer } = await authenticateAs('admin');
        await creditByHand(orderId, bearer, { reason: 'Late parcel', goodwillAmount: '50.00' });
        await creditByHand(orderId, bearer, {
            reason: 'Came back',
            goods: [{ productId: bookId, quantity: 2 }]
        });
        const [, stored] = await invoicingRepository.findCreditNotesByOrderId(orderId);
        // Without a cut line this would pass on `quantity` too.
        expect(stored.lines[0]).toMatchObject({ quantity: 1, returnedUnits: 2 });
        expect(stored.lines).toHaveLength(2);

        const rows = await documentsOf(orderId, bearer);

        expect(rows[2].goods).toEqual([
            { productId: bookId, title: stored.lines[0].title, units: 2 }
        ]);
    });

    it('names a book that came back though all of its money moved to another rate', async () => {
        const { orderId, bookId } = await invoicedTwoRates('15.00', 4);
        const { bearer } = await authenticateAs('admin');
        const books = (quantity: number) =>
            creditByHand(orderId, bearer, {
                reason: 'Came back',
                goods: [{ productId: bookId, quantity }]
            });
        // The goodwill takes 15.00 of the books' row, so three of them empty it.
        await creditByHand(orderId, bearer, { reason: 'Late parcel', goodwillAmount: '40.00' });
        await books(3);
        await books(1);
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes[2].lines[0]).toMatchObject({ unitPrice: '0.00', returnedUnits: 1 });

        const rows = await documentsOf(orderId, bearer);

        expect(rows[3].goods).toEqual([
            { productId: bookId, title: notes[2].lines[0].title, units: 1 }
        ]);
    });

    it('leaves a refund’s product out once a correction dropped its line from the live invoice', async () => {
        const { orderId, lampId, bookId } = await invoicedTwoRates('15.00', 4);
        const { bearer } = await authenticateAs('admin');
        await creditByHand(orderId, bearer, {
            reason: 'Came back',
            goods: [{ productId: lampId, quantity: 1 }]
        });
        await correctInvoice(orderId, 'event-1');
        const refund = (refundId: string, amount: string, ...productIds: string[]) =>
            issueCreditNote({
                orderId,
                refundId,
                paymentId: 'payment-1',
                amount,
                full: false,
                goods: {
                    lines: productIds.map((productId) => ({ productId, quantity: 1 })),
                    shipping: '0.00'
                }
            });
        await refund('refund-1', '20.00', lampId);
        await refund('refund-2', '30.00', lampId, bookId);

        const rows = await documentsOf(orderId, bearer);
        const fromRefunds = rows.filter((row) => row.reason === 'refund').map((row) => row.goods);

        expect(fromRefunds).toEqual([
            [],
            [expect.objectContaining({ productId: bookId, units: 1 })]
        ]);
    });

    it('names what a refund of the whole payment still took back after a note by hand', async () => {
        const { orderId, invoice, lampId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        await creditByHand(orderId, bearer, {
            reason: 'Came back',
            goods: [{ productId: lampId, quantity: 1 }]
        });
        await issueCreditNote({
            orderId,
            refundId: 'refund-1',
            paymentId: 'payment-1',
            amount: '50.00',
            full: true
        });

        const rows = await documentsOf(orderId, bearer);

        expect(rows[2]).toMatchObject({
            reason: 'refund',
            goods: [{ productId: lampId, title: invoice.lines[0].title, units: 1 }],
            reversed: false
        });
    });

    it('names no product on refunds with no goods, even when together they return the whole payment', async () => {
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const refund = (refundId: string) =>
            issueCreditNote({
                orderId,
                refundId,
                paymentId: 'payment-1',
                amount: '25.00',
                full: false
            });
        await refund('refund-1');
        await refund('refund-2');

        const [, first, last] = await documentsOf(orderId, bearer);

        expect([first.goods, last.goods]).toEqual([[], []]);
    });

    it('names no product on a correction, and keeps them on a note of the replaced invoice', async () => {
        await seedStartingRules();
        const { orderId, lampId, bookId } = await invoicedTwoRates('10.00', 1);
        const { bearer } = await authenticateAs('admin');
        await creditByHand(orderId, bearer, {
            reason: 'Came back',
            goods: [{ productId: lampId, quantity: 1 }]
        });
        const fixed = await api()
            .post(`/orders/${orderId}/invoice/line-category`)
            .set('Authorization', bearer)
            .send({ productId: bookId, category: 'Z' });
        expect(fixed.status).toBe(200);

        const rows = await documentsOf(orderId, bearer);

        expect(rows.find((row) => row.reason === 'correction')?.goods).toEqual([]);
        expect(rows.find((row) => row.reason === 'return')?.goods).toEqual([
            expect.objectContaining({ productId: lampId, units: 1 })
        ]);
    });

    it('says the same of a credit record on a sale record, reversed once a debit record cancels it', async () => {
        await seedInvoicingSetting({
            consumerInvoicePolicy: 'never',
            createdAt: new Date(Date.now() + 60_000)
        });
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const noteId = await creditByHand(orderId, bearer, {
            reason: 'Late parcel',
            goodwillAmount: '5.00'
        });

        const before = await documentsOf(orderId, bearer);
        await reverse(orderId, noteId, bearer);
        const after = await documentsOf(orderId, bearer);

        expect(before[1]).toMatchObject({ kind: 'credit_record', goods: [], reversed: false });
        expect(after[1]).toMatchObject({ kind: 'credit_record', goods: [], reversed: true });
        expect(after[2]).toMatchObject({ kind: 'debit_record' });
        expect(after[2]).not.toHaveProperty('goods');
        expect(after[2]).not.toHaveProperty('reversed');
    });

    it('is closed to a buyer, and 404 for an order that does not exist', async () => {
        const { orderId } = await invoicedWithNote();
        const { bearer: buyer } = await authenticateAs('user');
        const { bearer } = await authenticateAs('admin');

        const closed = await api().get(`/orders/${orderId}/documents`).set('Authorization', buyer);
        const missing = await api()
            .get(`/orders/${MISSING_ID}/documents`)
            .set('Authorization', bearer);

        expect(closed.status).toBe(403);
        expect(missing.status).toBe(404);
    });
});

describe('GET /orders/{id}/documents/{documentId}', () => {
    it('reads one document, and answers 404 for another order’s document or an unknown id', async () => {
        const { orderId, invoice } = await invoicedWithNote();
        const other = await invoicedWithNote();
        const { bearer } = await authenticateAs('admin');

        const found = await api()
            .get(`/orders/${orderId}/documents/${String(invoice._id)}`)
            .set('Authorization', bearer);
        const foreign = await api()
            .get(`/orders/${other.orderId}/documents/${String(invoice._id)}`)
            .set('Authorization', bearer);
        const unknown = await api()
            .get(`/orders/${orderId}/documents/${MISSING_ID}`)
            .set('Authorization', bearer);

        expect(found.status).toBe(200);
        expect(found.body).toMatchObject({ id: String(invoice._id), kind: 'invoice' });
        expect([foreign.status, unknown.status]).toEqual([404, 404]);
    });

    it('reads a credit note with its reason, and a debit note, by id', async () => {
        const { orderId } = await invoicedWithNote();
        const { bearer } = await authenticateAs('admin');
        const goodwill = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Late parcel', goodwillAmount: '5.00' });
        const readNote = () =>
            api()
                .get(`/orders/${orderId}/documents/${String(goodwill.body.id)}`)
                .set('Authorization', bearer);
        const unreversed = await readNote();
        await reverse(orderId, String(goodwill.body.id), bearer);
        const [debit] = await invoicingRepository.findDebitNotesByOrderId(orderId);

        const note = await readNote();
        const reversal = await api()
            .get(`/orders/${orderId}/documents/${String(debit._id)}`)
            .set('Authorization', bearer);

        expect(unreversed.body).toMatchObject({ reversed: false });
        expect(note.body).toMatchObject({
            kind: 'credit_note',
            reason: 'goodwill',
            reversible: false,
            goods: [],
            reversed: true
        });
        expect(reversal.body).toMatchObject({ kind: 'debit_note', reversible: false });
        expect(reversal.body).not.toHaveProperty('reason');
        expect(reversal.body).not.toHaveProperty('goods');
        expect(reversal.body).not.toHaveProperty('reversed');
    });
});

/** The rows of the order's notes by hand, oldest first. */
const byHandRows = (orderId: string, bearer: string) =>
    documentsOf(orderId, bearer).then((rows) =>
        rows.filter((row) => row.reason === 'goodwill' || row.reason === 'return')
    );

describe('GET /orders/{id}/documents: what a reversible row says', () => {
    /** The fields only a reversible row carries. */
    const FIELDS = ['duplicate', 'issueAgain', 'issueAgainAmount', 'accountantFirst'];

    const expectNoFields = (row: Record<string, unknown>) => {
        for (const field of FIELDS) expect(row).not.toHaveProperty(field);
    };

    it('says the counts of a duplicate, what to issue again and why to ask the accountant', async () => {
        const { orderId, lamp } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const note = await byHand(orderId, { goods: one(lamp) });
        await returned(orderId, one(lamp), '100.00');

        const [row] = await byHandRows(orderId, bearer);

        expect(row).toMatchObject({
            reversible: true,
            duplicate: {
                units: [{ productId: lamp, title: note.lines[0].title, credited: 2, back: 1 }]
            },
            issueAgain: [],
            issueAgainAmount: '40.00',
            accountantFirst: ['moved_rate', 'several_rates']
        });
        const rows = await documentsOf(orderId, bearer);
        for (const other of rows.filter((one_) => one_.id !== row.id)) expectNoFields(other);
    });

    it('says the VAT moved when the lamp’s money went to the books’ row, with nothing to issue', async () => {
        const { orderId, productIds } = await paidOrderOf([
            { price: '100.00', taxClass: 'standard', quantity: 1 },
            { price: '15.00', taxClass: 'reduced', quantity: 10 }
        ]);
        const [lamp] = productIds;
        const { bearer } = await authenticateAs('admin');
        await byHand(orderId, { goods: one(lamp) });
        await returned(orderId, one(lamp), '100.00');

        const [row] = await byHandRows(orderId, bearer);

        expect(row).toMatchObject({ issueAgain: [], issueAgainAmount: '0.00' });
        expect(row.accountantFirst).toEqual(['moved_rate']);
    });

    it.each([
        ['the lamp’s own refund', ['lamp'], '100.00'],
        ['one refund of the lamp and a book', ['lamp', 'book'], '115.00']
    ] as const)(
        'after a correction, warns on a goodwill note of %s',
        async (_case, names, amount) => {
            const order = await paidOrder();
            const { orderId, lamp } = order;
            const { bearer } = await authenticateAs('admin');
            await byHand(orderId, { goods: one(lamp) });
            await corrected(orderId);
            await byHand(orderId, { goodwillAmount: '20.00' });
            await returned(
                orderId,
                names.map((name) => ({ productId: order[name], quantity: 1 })),
                amount
            );

            const rows = await byHandRows(orderId, bearer);
            const goodwill = rows.find((row) => row.reason === 'goodwill');

            expect(goodwill?.issueAgainAmount).toBe('0.00');
            expect(goodwill?.accountantFirst).toEqual(expect.arrayContaining(['moved_rate']));
        }
    );

    it('says other notes by hand stand, after a correction left one on the replaced invoice', async () => {
        const { orderId, lamp } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        await byHand(orderId, { goods: one(lamp) });
        await corrected(orderId);
        await byHand(orderId, { goodwillAmount: '20.00' });
        await returned(orderId, one(lamp), '100.00');

        const rows = await byHandRows(orderId, bearer);
        const goodwill = rows.find((row) => row.reason === 'goodwill');

        expect(goodwill?.accountantFirst).toEqual(['moved_rate', 'other_notes']);
        expect(goodwill).not.toHaveProperty('duplicate');
    });

    it('says nothing more of a plain goodwill note, nor of two with no refund', async () => {
        const { orderId } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        await byHand(orderId, { goodwillAmount: '20.00' });
        const plain = await byHandRows(orderId, bearer);
        await byHand(orderId, { goodwillAmount: '20.00' });

        const two = await byHandRows(orderId, bearer);

        for (const row of [...plain, ...two]) {
            expect(row).toMatchObject({
                reversible: true,
                issueAgain: [],
                issueAgainAmount: '0.00',
                accountantFirst: []
            });
            expect(row).not.toHaveProperty('duplicate');
        }
        expect([plain.length, two.length]).toEqual([1, 2]);
    });

    it('says the VAT moved for 50.00 goodwill on a 250.00 invoice, then the lamp returned', async () => {
        const { orderId, productIds } = await paidOrderOf([
            { price: '100.00', taxClass: 'standard', quantity: 1 },
            { price: '15.00', taxClass: 'reduced', quantity: 10 }
        ]);
        const [lamp] = productIds;
        const { bearer } = await authenticateAs('admin');
        await byHand(orderId, { goodwillAmount: '50.00' });
        await returned(orderId, one(lamp), '100.00');

        const [row] = await byHandRows(orderId, bearer);

        expect(row.accountantFirst).toEqual(['moved_rate']);
    });

    it('says a bank kept money after a lost chargeback', async () => {
        const { orderId } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        await byHand(orderId, { goodwillAmount: '20.00' });
        await loseChargeback(orderId, '20.00');

        const [row] = await byHandRows(orderId, bearer);

        expect(row.accountantFirst).toEqual(['bank_kept']);
    });

    it('drops them once the note is reversed, and once the whole payment is back', async () => {
        const reversedOne = await paidOrder();
        const back = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const note = await byHand(reversedOne.orderId, { goodwillAmount: '20.00' });
        await reverse(reversedOne.orderId, String(note._id), bearer);
        await byHand(back.orderId, { goodwillAmount: '20.00' });
        await refund(back.orderId);

        const [afterReversal] = await byHandRows(reversedOne.orderId, bearer);
        const [afterRefund] = await byHandRows(back.orderId, bearer);

        for (const row of [afterReversal, afterRefund]) {
            expect(row.reversible).toBe(false);
            expectNoFields(row);
        }
    });
});
