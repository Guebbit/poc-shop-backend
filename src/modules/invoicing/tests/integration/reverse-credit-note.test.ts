/**
 * @module
 * `POST /orders/{id}/credit-notes/{creditNoteId}/reverse` — staff cancel a credit note with a
 * debit note (a TD05) that mirrors it, takes the invoice series' next number and leaves the invoice
 * with what the note took off it. Only a note on the live invoice for goodwill or with no goods can be reversed, and
 * only once.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs } from '@tests/http';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, timelineOf, toOrderItem } from '@modules/orders/tests/factories';
import { seedStartingRates, seedStartingRules } from '@modules/tax-rules/tests/factories';
import { observePort } from '@tests/ports';
import * as auditPort from '@infrastructure/observability/audit';
import { outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import { creditNoteNumberCounterModel, invoiceNumberCounterModel } from '../../model';
import { invoicingRepository, invoicingSettingRepository } from '../../repository';
import { invoicingAuditActions } from '../../audit';
import { invoicingService } from '../../services';
import { issueCreditNote, seedInvoicingSetting, waitForInvoice, buyer } from '../factories';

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

/** A paid, invoiced order of `quantity` lamps at `price` and the standard rate, billed to `country`. */
const invoicedOrder = async (price = '100.00', quantity = 1, country = 'IT') => {
    const user = await buyer();
    const lamp = await createProduct({ price });
    const order = await createOrder(user, [toOrderItem(lamp, quantity)], {
        billingAddress: { fullName: 'Ada', street: '1 Way', city: 'Town', zip: '10000', country }
    });
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    await waitForInvoice(orderId);
    return { orderId, productId: String(lamp._id) };
};

/** A goodwill note of `amount`, through the staff route; its id. */
const issueGoodwill = (orderId: string, bearer: string, amount: string) =>
    api()
        .post(`/orders/${orderId}/credit-notes`)
        .set('Authorization', bearer)
        .send({ reason: 'Late parcel', goodwillAmount: amount })
        .then((response) => {
            expect(response.status).toBe(201);
            return String(response.body.id);
        });

/** Both numbering counters' documents: the invoice series, then the credit-note one. */
const counters = () =>
    Promise.all([
        invoiceNumberCounterModel.findOne().lean(),
        creditNoteNumberCounterModel.findOne().lean()
    ]);

/** Reverse a credit note through the route. */
const reverse = (orderId: string, creditNoteId: string, bearer: string, key?: string) => {
    const request = api()
        .post(`/orders/${orderId}/credit-notes/${creditNoteId}/reverse`)
        .set('Authorization', bearer);
    return (key === undefined ? request : request.set('Idempotency-Key', key)).send();
};

describe('POST /orders/{id}/credit-notes/{creditNoteId}/reverse', () => {
    it('cancels a goodwill note with a debit note from the invoice series, and leaves a timeline and an audit row', async () => {
        const auditSpy = observePort(auditPort.emitAuditEvent);
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const noteId = await issueGoodwill(orderId, bearer, '20.00');

        const response = await reverse(orderId, noteId, bearer);

        expect(response.status).toBe(201);
        const [debit] = await invoicingRepository.findDebitNotesByOrderId(orderId);
        expect(response.headers.location).toBe(`/orders/${orderId}/documents/${String(debit._id)}`);
        expect(response.body).toMatchObject({
            id: String(debit._id),
            kind: 'debit_note',
            number: debit.number,
            grandTotal: '20.00',
            sendable: false,
            reversible: false
        });
        // The invoice took 1, the debit note 2; the credit-note series moved only for the goodwill note.
        expect(debit.number).toMatch(/-2$|-000002$/);
        const [invoiceCounter, creditCounter] = await counters();
        expect([invoiceCounter?.seq, creditCounter?.seq]).toEqual([2, 1]);
        expect(debit.reason).toBe('credit_note_reversed');
        expect(String(debit.reversesCreditNoteId)).toBe(noteId);
        const timeline = await timelineOf(orderId);
        expect(timeline.find((entry) => entry.type === 'debit_note_issued')?.data).toEqual({
            debitNoteId: String(debit._id),
            number: debit.number,
            creditNoteId: noteId,
            creditNoteNumber: debit.reversesCreditNoteNumber
        });
        const audited = auditSpy.mock.calls
            .map(([entry]) => entry)
            .filter((entry) => entry.action === invoicingAuditActions.ADMIN_CREDIT_NOTE_REVERSED);
        expect(audited).toHaveLength(1);
        expect(audited[0].metadata).toEqual({ orderId, debitNoteId: String(debit._id) });
    });

    it('mirrors the note’s lines, VAT rows and totals, so the VAT of the two cancels to the cent', async () => {
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const noteId = await issueGoodwill(orderId, bearer, '20.00');

        await reverse(orderId, noteId, bearer);

        const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);
        const [debit] = await invoicingRepository.findDebitNotesByOrderId(orderId);
        expect(debit.lines.map((line) => [line.title, line.unitPrice, line.taxRate])).toEqual(
            note.lines.map((line) => [line.title, line.unitPrice, line.taxRate])
        );
        expect(debit.taxSummary.map((row) => [row.rate, row.taxAmount, row.grossAmount])).toEqual(
            note.taxSummary.map((row) => [row.rate, row.taxAmount, row.grossAmount])
        );
        expect([debit.netTotal, debit.taxTotal, debit.grandTotal]).toEqual([
            note.netTotal,
            note.taxTotal,
            note.grandTotal
        ]);
        expect(debit.invoiceNumber).toBe(note.invoiceNumber);
        expect(debit.billingAddress).toBeDefined();
    });

    it('issues one debit note for the same Idempotency-Key sent twice, and replays the first answer', async () => {
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const noteId = await issueGoodwill(orderId, bearer, '20.00');
        const key = crypto.randomUUID();

        const first = await reverse(orderId, noteId, bearer, key);
        const again = await reverse(orderId, noteId, bearer, key);

        expect([first.status, again.status]).toEqual([201, 201]);
        expect(again.headers['idempotent-replayed']).toBe('true');
        expect(again.body).toEqual(first.body);
        expect(await invoicingRepository.findDebitNotesByOrderId(orderId)).toHaveLength(1);
    });

    it('answers 409 ORDER_CREDIT_NOTE_ALREADY_REVERSED the second time, and writes nothing', async () => {
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const noteId = await issueGoodwill(orderId, bearer, '20.00');
        await reverse(orderId, noteId, bearer);

        const response = await reverse(orderId, noteId, bearer);

        expect(response.status).toBe(409);
        expect(response.body.errors[0].code).toBe('ORDER_CREDIT_NOTE_ALREADY_REVERSED');
        expect(await invoicingRepository.findDebitNotesByOrderId(orderId)).toHaveLength(1);
        const [invoiceCounter] = await counters();
        expect(invoiceCounter?.seq).toBe(2);
    });

    it('counts the digital sale again: the debit note carries the digital amount its note took off', async () => {
        const user = await buyer();
        const game = await createProduct({ price: '122.00', requiresShipping: false });
        const order = await createOrder(user, [toOrderItem(game, 1)], {
            billingAddress: {
                fullName: 'Hans',
                street: '1 Str',
                city: 'Berlin',
                zip: '10115',
                country: 'DE'
            }
        });
        const orderId = String(order._id);
        await markPaid(orderId, undefined, new Date());
        await waitForInvoice(orderId);
        const { bearer } = await authenticateAs('admin');
        const before = await invoicingService.digitalSalesCount();
        const noteId = await issueGoodwill(orderId, bearer, '61.00');
        const reduced = await invoicingService.digitalSalesCount();

        const response = await reverse(orderId, noteId, bearer);

        expect(response.status).toBe(201);
        const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);
        const [debit] = await invoicingRepository.findDebitNotesByOrderId(orderId);
        expect(note.digitalSale).toMatchObject({ country: 'DE', net: '50.00' });
        expect(debit.digitalSale).toMatchObject({ country: 'DE', net: '50.00' });
        expect([before.thisYear, reduced.thisYear]).toEqual(['100.00', '50.00']);
        expect(await invoicingService.digitalSalesCount()).toEqual(before);
    });

    it('refuses a refund-backed note and a note for returned goods with 409 ORDER_CREDIT_NOTE_NOT_REVERSIBLE', async () => {
        const { orderId, productId } = await invoicedOrder('25.00', 2);
        const { bearer } = await authenticateAs('admin');
        await issueCreditNote({
            orderId,
            refundId: 'refund-1',
            paymentId: 'payment-1',
            amount: '10.00',
            full: false
        });
        await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Came back', goods: [{ productId, quantity: 1 }] });
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes.map((note) => note.reason)).toEqual(['refund', 'return']);

        const answers = await Promise.all(
            notes.map((note) => reverse(orderId, String(note._id), bearer))
        );

        expect(answers.map((answer) => answer.status)).toEqual([409, 409]);
        expect(answers.map((answer) => answer.body.errors[0].code)).toEqual([
            'ORDER_CREDIT_NOTE_NOT_REVERSIBLE',
            'ORDER_CREDIT_NOTE_NOT_REVERSIBLE'
        ]);
        expect(await invoicingRepository.findDebitNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('answers 404 ORDER_CREDIT_NOTE_NOT_ISSUED for another order’s note', async () => {
        const { orderId } = await invoicedOrder();
        const other = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const noteId = await issueGoodwill(other.orderId, bearer, '20.00');

        const response = await reverse(orderId, noteId, bearer);

        expect(response.status).toBe(404);
        expect(response.body.errors[0].code).toBe('ORDER_CREDIT_NOTE_NOT_ISSUED');
        expect(await invoicingRepository.findDebitNotesByOrderId(other.orderId)).toHaveLength(0);
    });

    it('refuses a note of an invoice a correction cancelled, because the new invoice is the live one now', async () => {
        const user = await buyer();
        const lamp = await createProduct({ price: '100.00', taxClass: 'standard' });
        const book = await createProduct({ price: '10.00', taxClass: 'reduced' });
        const order = await createOrder(user, [toOrderItem(lamp, 1), toOrderItem(book, 1)]);
        const orderId = String(order._id);
        await markPaid(orderId, undefined, new Date());
        await waitForInvoice(orderId);
        const { bearer } = await authenticateAs('admin');
        // The smallest goodwill goes to the row with the most room, the lamp's, so a fix to the book goes through.
        const noteId = await issueGoodwill(orderId, bearer, '0.01');
        const fixed = await api()
            .post(`/orders/${orderId}/invoice/line-category`)
            .set('Authorization', bearer)
            .send({ productId: String(book._id), category: 'Z' });
        expect(fixed.status).toBe(200);

        const response = await reverse(orderId, noteId, bearer);

        expect(response.status).toBe(409);
        expect(response.body.errors[0].code).toBe('ORDER_CREDIT_NOTE_NOT_REVERSIBLE');
    });

    it('writes a debit record on an order that has only a sale record: a return code after the credit records, no transmission', async () => {
        await invoicingSettingRepository.create({
            consumerInvoicePolicy: 'never',
            askedIds: [],
            stopMark: '9000.00',
            createdAt: new Date(Date.now() + 60_000),
            createdBy: 'test'
        });
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const first = await issueGoodwill(orderId, bearer, '5.00');
        const second = await issueGoodwill(orderId, bearer, '6.00');

        const one = await reverse(orderId, first, bearer);
        const two = await reverse(orderId, second, bearer);

        expect([one.status, two.status]).toEqual([201, 201]);
        const sale = await invoicingRepository.findInvoiceByOrderId(orderId);
        const debits = await invoicingRepository.findDebitNotesByOrderId(orderId);
        expect(debits.map((debit) => debit.kind)).toEqual(['debit_record', 'debit_record']);
        expect(debits.map((debit) => debit.returnCode)).toEqual([
            `${sale?.number}-3`,
            `${sale?.number}-4`
        ]);
        expect(debits.map((debit) => debit.number)).toEqual(
            debits.map((debit) => debit.returnCode)
        );
        expect(debits[0].transmission).toBeUndefined();
        expect(debits[0].stampDuty).toBeUndefined();
        const timeline = await timelineOf(orderId);
        expect(timeline.map((entry) => entry.type)).toContain('debit_record_issued');
    });

    it('gives a refund’s credit record and a reversal’s debit record started together two different return codes', async () => {
        await invoicingSettingRepository.create({
            consumerInvoicePolicy: 'never',
            askedIds: [],
            stopMark: '9000.00',
            createdAt: new Date(Date.now() + 60_000),
            createdBy: 'test'
        });
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const goodwill = await issueGoodwill(orderId, bearer, '5.00');

        await Promise.all([
            reverse(orderId, goodwill, bearer),
            issueCreditNote({
                orderId,
                refundId: 'refund-1',
                paymentId: 'payment-1',
                amount: '10.00',
                full: false
            })
        ]);

        const [credits, debits] = await Promise.all([
            invoicingRepository.findCreditNotesByOrderId(orderId),
            invoicingRepository.findDebitNotesByOrderId(orderId)
        ]);
        const codes = [...credits, ...debits].map((record) => record.returnCode);
        expect(codes).toHaveLength(3);
        expect(new Set(codes).size).toBe(3);
    });

    it('freezes the debit note’s own stamp and says so when a stamped note goes abroad outside SdI', async () => {
        const user = await buyer();
        const course = await createProduct({
            price: '100.00',
            taxClass: 'zero',
            vatCategory: 'E',
            vatExemptionReason: 'art_10'
        });
        const order = await createOrder(user, [toOrderItem(course, 1)], {
            billingAddress: {
                fullName: 'Hans',
                street: '1 Weg',
                city: 'Berlin',
                zip: '10115',
                country: 'DE'
            }
        });
        const orderId = String(order._id);
        await markPaid(orderId, undefined, new Date());
        await waitForInvoice(orderId);
        const { bearer } = await authenticateAs('admin');
        const noteId = await issueGoodwill(orderId, bearer, '90.00');

        await reverse(orderId, noteId, bearer);
        await settleOutboxNudges();

        const [debit] = await invoicingRepository.findDebitNotesByOrderId(orderId);
        expect(debit.stampDuty?.amount).toBe('2.00');
        expect(debit.transmission?.status).toBe('not_sent');
        const rows = await outboxEventModel
            .find({ name: 'invoicing.stamp_outside_sdi', 'payload.documentKind': 'debit_note' })
            .lean();
        expect(rows.map((row) => (row.payload as { documentId: string }).documentId)).toEqual([
            String(debit._id)
        ]);
        // Relayed by the pass the reversal woke: nothing else here runs one after it.
        expect(rows.map((row) => row.status)).toEqual(['published']);
    });
});
