/**
 * @module
 * `POST /orders/{id}/invoice/line-category` — staff pick the category of a line that was paid as
 * taxed because its class went to 0 % after checkout: the invoice is cancelled and a new one issued
 * with the line at 0 % under `E` or `Z`, the gross kept; the order's own line follows in the same
 * transaction.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs, authenticateAsRole, staleBearerFor } from '@tests/http';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, orderRepository, toOrderItem } from '@modules/orders/tests/factories';
import { startOfShopDay } from '@modules/shop';
import {
    addExemptionReason,
    dayFromToday,
    seedStartingRates,
    seedStartingRules
} from '@modules/tax-rules/tests/factories';
import { createAdminUser } from '@modules/users/tests/factories';
import { toMinorUnits } from '@domain-primitives/money';
import { observePort } from '@tests/ports';
import * as auditPort from '@infrastructure/observability/audit';
import { outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import { invoiceNumberCounterModel, creditNoteNumberCounterModel } from '../../model';
import { invoicingRepository } from '../../repository';
import { correctInvoice } from '../../services/correct-invoice';
import { invoicingAuditActions } from '../../audit';
import {
    buyer,
    byHand,
    issueCreditNote,
    one,
    paidOrderOf,
    returned,
    seedInvoicingSetting,
    waitForInvoice
} from '../factories';

jest.mock('@infrastructure/observability/audit', () =>
    jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()
);

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedStartingRules);
beforeEach(seedInvoicingSetting);
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

/** A paid, invoiced order of one 122.00 lamp at 22 %, billed to `country`. */
const invoicedOrder = async (price = '122.00', country = 'IT') => {
    const user = await buyer();
    const lamp = await createProduct({ price });
    const order = await createOrder(user, [toOrderItem(lamp, 1)], {
        billingAddress: { fullName: 'Ada', street: '1 Way', city: 'Town', zip: '10000', country }
    });
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    const invoice = await waitForInvoice(orderId);
    return { orderId, productId: String(lamp._id), invoice };
};

/** Fix a line's VAT category through the route. */
const fix = (orderId: string, bearer: string, body: object) =>
    api().post(`/orders/${orderId}/invoice/line-category`).set('Authorization', bearer).send(body);

/** Both numbering counters' running sequence. */
const counters = () =>
    Promise.all([
        invoiceNumberCounterModel.findOne().lean(),
        creditNoteNumberCounterModel.findOne().lean()
    ]);

/** The `invoicing.line_category_blocked` payloads written so far. */
const blockedEvents = () =>
    outboxEventModel
        .find({ name: 'invoicing.line_category_blocked' })
        .lean()
        .then((rows) => rows.map((row) => row.payload));

/** The VAT of some documents, summed in minor units. */
const taxOf = (documents: readonly { taxTotal: string }[]) =>
    documents.reduce((sum, document) => sum + toMinorUnits(document.taxTotal, 'EUR'), 0);

/** A goodwill note of `amount`, through the staff route. */
const goodwill = (orderId: string, bearer: string, amount: string) =>
    api()
        .post(`/orders/${orderId}/credit-notes`)
        .set('Authorization', bearer)
        .send({ reason: 'Late parcel', goodwillAmount: amount });

/** A paid, invoiced order over two VAT rows: a 100.00 lamp and 60.00 of books, after a 40.00 goodwill. */
const goodwillOverTwoRates = async (bookPrice = '60.00', bookCount = 1) => {
    const user = await buyer();
    const lamp = await createProduct({ price: '100.00', taxClass: 'standard' });
    const book = await createProduct({ price: bookPrice, taxClass: 'reduced' });
    const order = await createOrder(user, [toOrderItem(lamp, 1), toOrderItem(book, bookCount)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    const invoice = await waitForInvoice(orderId);
    const { bearer } = await authenticateAs('admin');
    const issued = await goodwill(orderId, bearer, '40.00');
    expect(issued.status).toBe(201);
    const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);
    const refused = () => fix(orderId, bearer, { productId: String(lamp._id), category: 'Z' });
    return { orderId, bearer, invoice, note, bookId: String(book._id), refused };
};

describe('POST /orders/{id}/invoice/line-category', () => {
    it('cancels the invoice and issues a new one with the line exempt, the gross kept', async () => {
        const { orderId, productId, invoice } = await invoicedOrder('122.00');
        const { bearer } = await authenticateAs('admin');

        const response = await fix(orderId, bearer, {
            productId,
            category: 'E',
            reasonKey: 'art_10'
        });

        expect(response.status).toBe(200);
        const reissued = await invoicingRepository.findInvoiceByOrderId(orderId);
        expect(String(reissued?._id)).not.toBe(String(invoice._id));
        expect(String(reissued?.replacesInvoiceId)).toBe(String(invoice._id));
        expect(reissued?.lines[0]).toMatchObject({
            vatCategory: 'E',
            vatExemptionReason: 'art_10',
            taxRate: 0
        });
        expect(reissued?.grandTotal).toBe('122.00');
        expect(reissued?.taxTotal).toBe('0.00');
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes.map((note) => note.reason)).toEqual(['correction']);
    });

    it('corrects once for the same Idempotency-Key sent twice, and replays the first answer', async () => {
        const { orderId, productId } = await invoicedOrder('122.00');
        const { bearer } = await authenticateAs('admin');
        const key = crypto.randomUUID();
        const send = () =>
            fix(orderId, bearer, { productId, category: 'E', reasonKey: 'art_10' }).set(
                'Idempotency-Key',
                key
            );

        const first = await send();
        const again = await send();

        expect([first.status, again.status]).toEqual([200, 200]);
        expect(again.headers['idempotent-replayed']).toBe('true');
        expect(again.body).toEqual(first.body);
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes.map((note) => note.reason)).toEqual(['correction']);
    });

    it('moves the order’s own line and VAT summary with the new invoice', async () => {
        const { orderId, productId } = await invoicedOrder('122.00');
        const { bearer } = await authenticateAs('admin');

        await fix(orderId, bearer, { productId, category: 'E', reasonKey: 'art_10' });

        const order = await orderRepository.findById(orderId);
        expect(order?.items[0].product).toMatchObject({ vatCategory: 'E', taxRate: 0 });
        // taxSummary is built when the order is serialised, so the route body is what staff see.
        const response = await api().get(`/orders/${orderId}`).set('Authorization', bearer);
        expect(response.status).toBe(200);
        expect(response.body.taxSummary).toEqual([
            expect.objectContaining({
                category: 'E',
                rate: 0,
                grossAmount: '122.00',
                taxAmount: '0.00'
            })
        ]);
    });

    it('stamps the new invoice by the stamp rule, and tells staff when it cannot go through SdI', async () => {
        const { orderId, productId } = await invoicedOrder('122.00', 'DE');
        const { bearer } = await authenticateAs('admin');
        // The payment's own relay pass has to be over, or it could publish the row asserted below.
        await settleOutboxNudges();

        await fix(orderId, bearer, { productId, category: 'E', reasonKey: 'art_10' });
        await settleOutboxNudges();

        const reissued = await invoicingRepository.findInvoiceByOrderId(orderId);
        expect(reissued?.stampDuty?.amount).toBe('2.00');
        const rows = await outboxEventModel.find({ name: 'invoicing.stamp_outside_sdi' }).lean();
        expect(rows.map((row) => [row.payload, row.status])).toContainEqual([
            expect.objectContaining({ documentId: String(reissued?._id) }),
            'published'
        ]);
    });

    it('writes one audit row', async () => {
        const auditSpy = observePort(auditPort.emitAuditEvent);
        const { orderId, productId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        await fix(orderId, bearer, { productId, category: 'Z' });

        const rows = auditSpy.mock.calls
            .map(([entry]) => entry)
            .filter(
                (entry) => entry.action === invoicingAuditActions.ADMIN_INVOICE_LINE_CATEGORY_FIXED
            );
        expect(rows).toHaveLength(1);
        expect(rows[0].metadata).toEqual({ orderId, productId, category: 'Z' });
    });

    it('refuses a reason that was not in force on the invoice’s day, a reason with Z, and E without one', async () => {
        const { orderId, productId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        const unknown = await fix(orderId, bearer, { productId, category: 'E', reasonKey: 'nope' });
        const withZ = await fix(orderId, bearer, { productId, category: 'Z', reasonKey: 'art_10' });
        const without = await fix(orderId, bearer, { productId, category: 'E' });

        expect([unknown.status, withZ.status, without.status]).toEqual([422, 422, 422]);
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('refuses a reason that exists but only starts tomorrow, as not in force on the invoice’s day', async () => {
        await addExemptionReason({
            key: 'tomorrow_only',
            naturaCode: 'N4',
            validFrom: startOfShopDay(dayFromToday(1))
        });
        const { orderId, productId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        const response = await fix(orderId, bearer, {
            productId,
            category: 'E',
            reasonKey: 'tomorrow_only'
        });

        expect(response.status).toBe(422);
        expect(response.body.errors[0].details?.field).toBe('reasonKey');
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('lets a moderator pick Z, and refuses E for them: the exempt list is read:TaxRule’s', async () => {
        const { orderId, productId } = await invoicedOrder();
        const { bearer } = await authenticateAsRole('moderator');

        const exempt = await fix(orderId, bearer, {
            productId,
            category: 'E',
            reasonKey: 'art_10'
        });

        expect(exempt.status).toBe(422);
        expect(exempt.body.errors[0].details?.field).toBe('category');
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
        const zero = await fix(orderId, bearer, { productId, category: 'Z' });
        expect(zero.status).toBe(200);
    });

    it('names the field when the reason key is missing or unknown', async () => {
        const { orderId, productId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        const missing = await fix(orderId, bearer, { productId, category: 'E' });
        const unknown = await fix(orderId, bearer, { productId, category: 'E', reasonKey: 'nope' });

        expect(missing.body.errors[0].details?.field).toBe('reasonKey');
        expect(unknown.body.errors[0].details?.field).toBe('reasonKey');
    });

    it('refuses a product credited in full, and leaves the invoice and the order alone', async () => {
        const user = await buyer();
        const lamp = await createProduct({ price: '122.00' });
        const book = await createProduct({ price: '50.00' });
        const order = await createOrder(user, [toOrderItem(lamp, 1), toOrderItem(book, 1)]);
        const orderId = String(order._id);
        await markPaid(orderId, undefined, new Date());
        const invoice = await waitForInvoice(orderId);
        await issueCreditNote({
            orderId,
            refundId: 'refund-1',
            paymentId: 'payment-1',
            amount: '122.00',
            full: false,
            goods: { lines: [{ productId: String(lamp._id), quantity: 1 }], shipping: '0.00' }
        });
        const { bearer } = await authenticateAs('admin');

        const response = await fix(orderId, bearer, {
            productId: String(lamp._id),
            category: 'Z'
        });

        expect(response.status).toBe(422);
        expect(response.body.errors[0].details?.field).toBe('productId');
        const live = await invoicingRepository.findInvoiceByOrderId(orderId);
        expect(String(live?._id)).toBe(String(invoice._id));
        const stored = await orderRepository.findById(orderId);
        expect(stored?.items[0].product).toMatchObject({ vatCategory: 'S' });
    });

    describe('when an amount with no product sits on the line’s VAT row', () => {
        it('refuses with a 409 that names the note and the steps, and changes nothing', async () => {
            const { orderId, productId, invoice } = await invoicedOrder('122.00');
            const { bearer } = await authenticateAs('admin');
            const issued = await goodwill(orderId, bearer, '20.00');
            expect(issued.status).toBe(201);
            const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);
            const before = await counters();

            const response = await fix(orderId, bearer, { productId, category: 'Z' });

            expect(response.status).toBe(409);
            expect(response.body.errors[0].code).toBe('ORDER_INVOICE_LINE_ALREADY_DISCOUNTED');
            expect(response.body.errors[0].message).toContain(`${note.number} (20.00 EUR)`);
            expect(response.body.errors[0].message).toContain('1. Reverse');
            const live = await invoicingRepository.findInvoiceByOrderId(orderId);
            expect(String(live?._id)).toBe(String(invoice._id));
            expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(1);
            const stored = await orderRepository.findById(orderId);
            expect(stored?.items[0].product).toMatchObject({ vatCategory: 'S' });
            expect(await counters()).toEqual(before);
        });

        it('tells staff through one outbox event, naming the note, and writes it once per refusal', async () => {
            const { orderId, productId, invoice } = await invoicedOrder('122.00');
            const { bearer } = await authenticateAs('admin');
            await goodwill(orderId, bearer, '20.00');
            const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);

            await fix(orderId, bearer, { productId, category: 'Z' });

            expect(await blockedEvents()).toEqual([
                {
                    orderId,
                    invoiceId: String(invoice._id),
                    invoiceNumber: invoice.number,
                    productId,
                    category: 'Z',
                    title: invoice.lines[0].title,
                    rate: 0.22,
                    currency: 'EUR',
                    notes: [
                        {
                            id: String(note._id),
                            number: note.number,
                            amount: '20.00',
                            total: '20.00',
                            reversible: true
                        }
                    ]
                }
            ]);
        });

        it('tells the accountant’s share apart: a refund-backed note is named, not offered a reversal', async () => {
            const { orderId, productId } = await invoicedOrder('122.00');
            await issueCreditNote({
                orderId,
                refundId: 'refund-1',
                paymentId: 'payment-1',
                amount: '20.00',
                full: false
            });
            const { bearer } = await authenticateAs('admin');

            const response = await fix(orderId, bearer, { productId, category: 'Z' });

            expect(response.status).toBe(409);
            expect(response.body.errors[0].message).toContain('accountant');
            expect(response.body.errors[0].message).not.toContain('Do this in order');
            expect(await blockedEvents()).toEqual([
                expect.objectContaining({
                    currency: 'EUR',
                    notes: [expect.objectContaining({ total: '20.00', reversible: false })]
                })
            ]);
        });

        it('lets a fix through when the goodwill sits on another VAT row only', async () => {
            const user = await buyer();
            const lamp = await createProduct({ price: '100.00', taxClass: 'standard' });
            const book = await createProduct({ price: '10.00', taxClass: 'reduced' });
            const order = await createOrder(user, [toOrderItem(lamp, 1), toOrderItem(book, 1)]);
            const orderId = String(order._id);
            await markPaid(orderId, undefined, new Date());
            await waitForInvoice(orderId);
            const { bearer } = await authenticateAs('admin');
            // The smallest goodwill goes to the row with the most room: the lamp's.
            const issued = await goodwill(orderId, bearer, '0.01');
            expect(issued.status).toBe(201);
            const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);
            const stored = await orderRepository.findById(orderId);
            const bookRate = stored?.items[1].product.taxRate;
            expect(note.lines.map((line) => line.taxRate)).not.toContain(bookRate);

            const response = await fix(orderId, bearer, {
                productId: String(book._id),
                category: 'Z'
            });

            expect(response.status).toBe(200);
            expect(await blockedEvents()).toEqual([]);
        });

        it('names the invoice itself, for the accountant, when an earlier reissue left an adjustment line on the row', async () => {
            const { orderId, productId } = await invoicedOrder('122.00');
            await issueCreditNote({
                orderId,
                refundId: 'refund-1',
                paymentId: 'payment-1',
                amount: '20.00',
                full: false
            });
            // The correction cancels what is left and reissues it, with one adjustment line on the row.
            await correctInvoice(orderId, undefined);
            const live = await invoicingRepository.findInvoiceByOrderId(orderId);
            expect(live?.lines.some((line) => line.productId === undefined)).toBe(true);
            const { bearer } = await authenticateAs('admin');

            const response = await fix(orderId, bearer, { productId, category: 'Z' });

            expect(response.status).toBe(409);
            expect(response.body.errors[0].code).toBe('ORDER_INVOICE_LINE_ALREADY_DISCOUNTED');
            expect(response.body.errors[0].message).toContain(String(live?.number));
            expect(response.body.errors[0].message).toContain('accountant');
            expect(await blockedEvents()).toEqual([
                expect.objectContaining({
                    notes: [],
                    currency: 'EUR',
                    adjustment: expect.stringMatching(/^-?\d+\.\d{2}$/)
                })
            ]);
        });

        it('gives the whole note’s total beside its smaller share on the row, and the 409 names it', async () => {
            const { note, refused } = await goodwillOverTwoRates();

            const response = await refused();

            expect(response.status).toBe(409);
            expect(response.body.errors[0].message).toContain(`${note.number} (40.00 EUR)`);
            expect(await blockedEvents()).toEqual([
                expect.objectContaining({
                    notes: [expect.objectContaining({ amount: '25.00', total: '40.00' })]
                })
            ]);
        });

        it.each([
            [
                'a refund-backed note',
                ({ orderId }: { orderId: string }) =>
                    issueCreditNote({
                        orderId,
                        refundId: 'refund-1',
                        paymentId: 'payment-1',
                        amount: '10.00',
                        full: false
                    })
            ],
            [
                // The book's row has 45.00 left, so 15.00 of its return lands on the lamp's row.
                'a return by hand whose money spills onto the row',
                ({
                    orderId,
                    bearer,
                    bookId
                }: {
                    orderId: string;
                    bearer: string;
                    bookId: string;
                }) =>
                    api()
                        .post(`/orders/${orderId}/credit-notes`)
                        .set('Authorization', bearer)
                        .send({ reason: 'Damaged', goods: [{ productId: bookId, quantity: 1 }] })
            ]
        ])('gives no steps beside %s: the accountant is asked first', async (_name, credit) => {
            const order = await goodwillOverTwoRates();
            await credit(order);
            const notes = await invoicingRepository.findCreditNotesByOrderId(order.orderId);
            const other = notes.find((note) => note.number !== order.note.number);

            const response = await order.refused();

            expect(response.status).toBe(409);
            const { message } = response.body.errors[0];
            expect(message).toContain(`no steps for it: ${String(other?.number)}.`);
            expect(message).toContain(`Also blocking this fix: ${order.note.number} (40.00 EUR).`);
            expect(message).toContain('accountant');
            expect(message).toContain('stays refused');
            expect(message).not.toContain('1. Reverse');
        });

        it('never offers to reverse a return note, even one that spilled whole onto another row', async () => {
            // The goodwill takes 15.00 of the books' row, so three returned books fill what is left and
            // the fourth's money lands entirely on the lamp's row.
            const { orderId, bearer, bookId, refused } = await goodwillOverTwoRates('15.00', 4);
            const returnBooks = (quantity: number) =>
                api()
                    .post(`/orders/${orderId}/credit-notes`)
                    .set('Authorization', bearer)
                    .send({ reason: 'Damaged', goods: [{ productId: bookId, quantity }] });
            const first = await returnBooks(3);
            const last = await returnBooks(1);
            expect([first.status, last.status]).toEqual([201, 201]);

            // The row is read before the attempt: a note that did get reversed would read false too.
            const listed = await api()
                .get(`/orders/${orderId}/documents`)
                .set('Authorization', bearer);
            const reversal = await api()
                .post(`/orders/${orderId}/credit-notes/${String(last.body.id)}/reverse`)
                .set('Authorization', bearer)
                .send();
            const response = await refused();

            expect(
                listed.body.items.find((row: { id: string }) => row.id === last.body.id)
            ).toMatchObject({ reversible: false });
            expect(reversal.status).toBe(409);
            expect(reversal.body.errors[0].code).toBe('ORDER_CREDIT_NOTE_NOT_REVERSIBLE');
            expect(response.status).toBe(409);
            const { message } = response.body.errors[0];
            expect(message).toContain(`no steps for it: ${String(last.body.number)}.`);
            expect(message).not.toContain('1. Reverse');
            expect(await blockedEvents()).toMatchObject([
                {
                    notes: expect.arrayContaining([
                        expect.objectContaining({ id: last.body.id, reversible: false })
                    ])
                }
            ]);
        });

        it('gives no steps beside a return note the order page offers to reverse, and says so', async () => {
            const { orderId, productIds } = await paidOrderOf([
                { price: '100.00', taxClass: 'standard', quantity: 1 },
                { price: '15.00', taxClass: 'reduced', quantity: 4 }
            ]);
            const [lampId, bookId] = productIds;
            const { bearer } = await authenticateAs('admin');
            // The goodwill takes 15.00 of the books' row, so the fourth book's money lands on the lamp's.
            await byHand(orderId, { goodwillAmount: '40.00' });
            await byHand(orderId, { goods: [{ productId: bookId, quantity: 3 }] });
            const spilled = await byHand(orderId, { goods: one(bookId) });
            await returned(orderId, one(bookId), '15.00');

            const listed = await api()
                .get(`/orders/${orderId}/documents`)
                .set('Authorization', bearer);
            const response = await fix(orderId, bearer, { productId: lampId, category: 'Z' });

            expect(
                listed.body.items.find((row: { id: string }) => row.id === String(spilled._id))
            ).toMatchObject({ reversible: true });
            expect(response.status).toBe(409);
            const { message } = response.body.errors[0];
            expect(message).toContain('accountant');
            expect(message).toContain('also where the order page offers Reverse');
            expect(message).not.toContain('1. Reverse');
        });

        it('lets a return note with goods through: it retags by product', async () => {
            const user = await buyer();
            const lamp = await createProduct({ price: '25.00' });
            const order = await createOrder(user, [toOrderItem(lamp, 2)]);
            const orderId = String(order._id);
            await markPaid(orderId, undefined, new Date());
            await waitForInvoice(orderId);
            const { bearer } = await authenticateAs('admin');
            const returned = await api()
                .post(`/orders/${orderId}/credit-notes`)
                .set('Authorization', bearer)
                .send({ reason: 'Damaged', goods: [{ productId: String(lamp._id), quantity: 1 }] });
            expect(returned.status).toBe(201);

            const response = await fix(orderId, bearer, {
                productId: String(lamp._id),
                category: 'Z'
            });

            expect(response.status).toBe(200);
            expect(await blockedEvents()).toEqual([]);
        });
    });

    it('repairs a blocked fix in three steps, and the VAT across the six documents nets to zero', async () => {
        const { orderId, productId } = await invoicedOrder('100.00');
        const { bearer } = await authenticateAs('admin');
        const issued = await goodwill(orderId, bearer, '20.00');
        const noteId = String(issued.body.id);
        const refused = await fix(orderId, bearer, { productId, category: 'Z' });
        expect(refused.status).toBe(409);

        const reversed = await api()
            .post(`/orders/${orderId}/credit-notes/${noteId}/reverse`)
            .set('Authorization', bearer);
        const fixed = await fix(orderId, bearer, { productId, category: 'Z' });
        const again = await goodwill(orderId, bearer, '20.00');

        expect([reversed.status, fixed.status, again.status]).toEqual([201, 200, 201]);
        const [invoices, notes, debits] = await Promise.all([
            invoicingRepository.findInvoicesByOrderId(orderId),
            invoicingRepository.findCreditNotesByOrderId(orderId),
            invoicingRepository.findDebitNotesByOrderId(orderId)
        ]);
        expect(invoices.length + notes.length + debits.length).toBe(6);
        // Invoices and debit notes add VAT, credit notes (the goodwill notes and the correction's) take it off.
        expect(Math.abs(taxOf(invoices) + taxOf(debits) - taxOf(notes))).toBeLessThanOrEqual(1);
        expect(await blockedEvents()).toHaveLength(1);
    });

    it('answers a stale session 401 REAUTH_REQUIRED and cancels nothing', async () => {
        const { orderId, productId, invoice } = await invoicedOrder();
        const admin = await createAdminUser();
        const bearer = await staleBearerFor(admin, 'critical');

        const response = await fix(orderId, bearer, { productId, category: 'Z' });

        expect(response.status).toBe(401);
        expect(response.body.errors[0].code).toBe('REAUTH_REQUIRED');
        const live = await invoicingRepository.findInvoiceByOrderId(orderId);
        expect(String(live?._id)).toBe(String(invoice._id));
    });
});
