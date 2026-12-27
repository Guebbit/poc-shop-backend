/**
 * @module
 * `POST /orders/{id}/credit-notes/{creditNoteId}/reverse` — staff cancel a credit note with a
 * debit note (a TD05) that mirrors it, takes the invoice series' next number and leaves the invoice
 * with what the note took off it. Only a note by hand on the live invoice, for goodwill or for goods a
 * refund credited too, can be reversed: once, while the whole payment is not back and no refund's
 * note is still on its way.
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
import { hasCreditLeft } from '../../services/stats';
import {
    byHand,
    buyer,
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
import { bouncedRefundOn, openRefundOn, settledRefundOn } from '@modules/payments/tests/factories';
import { insertSettledReturn } from '@modules/returns/tests/factories';
import { returnService } from '@modules/returns';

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

    it('answers ALREADY_REVERSED when the other reversal commits after this one looked for it', async () => {
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const noteId = await issueGoodwill(orderId, bearer, '20.00');
        await reverse(orderId, noteId, bearer);
        jest.spyOn(invoicingRepository, 'findDebitNoteByCreditNoteId').mockResolvedValueOnce(null);

        const response = await reverse(orderId, noteId, bearer);

        expect(response.status).toBe(409);
        expect(response.body.errors[0].code).toBe('ORDER_CREDIT_NOTE_ALREADY_REVERSED');
        expect(await invoicingRepository.findDebitNotesByOrderId(orderId)).toHaveLength(1);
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

/** Three lamps at 122.00, standard rate, paid by card. */
const threeLamps = async (policy: 'always' | 'never' = 'always') => {
    const { orderId, productIds } = await paidOrderOf(
        [{ price: '122.00', taxClass: 'standard', quantity: 3 }],
        policy
    );
    return { orderId, lamp: productIds[0] };
};

/** The staff's `reversible` and the figures beside it, of one note's document row. */
const rowOfNote = async (orderId: string, noteId: string, bearer: string) => {
    const response = await api().get(`/orders/${orderId}/documents`).set('Authorization', bearer);
    const rows = response.body.items as Record<string, unknown>[];
    return rows.find((row) => row.id === noteId);
};

/** Staff's own note, through the route: its status and, when issued, its id. */
const noteThroughRoute = (orderId: string, bearer: string, body: object) =>
    api()
        .post(`/orders/${orderId}/credit-notes`)
        .set('Authorization', bearer)
        .send({ reason: 'Again', ...body });

/** An amount in cents, to subtract without float noise. */
const cents = (amount: string) => Math.round(Number(amount) * 100);

/** Staff's note by hand, as the id the route takes. */
const byHandId = (orderId: string, body: Parameters<typeof byHand>[1]) =>
    byHand(orderId, body).then((note) => String(note._id));

/** A total less what the notes took from it, as the documents print it. */
const less = (of: string, taken: string[]) =>
    ((cents(of) - taken.reduce((sum, amount) => sum + cents(amount), 0)) / 100).toFixed(2);

/** What the live invoice still has, gross and VAT: the invoice less its unreversed notes. */
const leftOn = async (orderId: string) => {
    const invoice = await invoicingRepository.findInvoiceByOrderId(orderId);
    if (!invoice) throw new Error('no invoice');
    const notes = await invoicingRepository.findCreditNotesByInvoiceId(invoice._id);
    return {
        gross: less(
            invoice.grandTotal,
            notes.map((note) => note.grandTotal)
        ),
        vat: less(
            invoice.taxTotal,
            notes.map((note) => note.taxTotal)
        )
    };
};

/** The single error's code and message of a refusal. */
const refusalOf = (response: { status: number; body: { errors: { message: string }[] } }) => [
    response.status,
    response.body.errors[0].message
];

describe('reversing a duplicate: goods credited by hand and by their refund', () => {
    it.each([
        ['the note by hand first', false],
        ['the refund first', true]
    ])('offers it, %s, and leaves the refund’s own note standing', async (_case, refundFirst) => {
        const { orderId, lamp } = await threeLamps();
        const { bearer } = await authenticateAs('admin');
        const hand = () => byHandId(orderId, { goods: one(lamp) });
        const refunded = () => returned(orderId, one(lamp), '122.00');
        if (refundFirst) await refunded();
        const noteId = await hand();
        if (!refundFirst) await refunded();

        const response = await reverse(orderId, noteId, bearer);

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({ kind: 'debit_note', grandTotal: '122.00' });
        expect(await leftOn(orderId)).toMatchObject({ gross: '244.00' });
        const three = await noteThroughRoute(orderId, bearer, {
            goods: [{ productId: lamp, quantity: 3 }]
        });
        const two = await noteThroughRoute(orderId, bearer, {
            goods: [{ productId: lamp, quantity: 2 }]
        });
        expect([three.status, two.status]).toEqual([422, 201]);
    });

    it('writes a debit record on a sale record', async () => {
        const { orderId, lamp } = await threeLamps('never');
        const { bearer } = await authenticateAs('admin');
        const note = await byHand(orderId, { goods: one(lamp) });
        await returned(orderId, one(lamp), '122.00');

        const response = await reverse(orderId, String(note._id), bearer);

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({ kind: 'debit_record' });
    });

    it.each([
        [
            'the returns show both came back',
            async (orderId: string, lamp: string) => {
                await returned(orderId, one(lamp), '122.00');
                await insertSettledReturn({ orderId, lines: one(lamp) });
            }
        ],
        ['the refund names no goods', (orderId: string) => refund(orderId, '122.00')]
    ])('refuses it when %s', async (_case, after) => {
        const { orderId, lamp } = await threeLamps();
        const { bearer } = await authenticateAs('admin');
        const noteId = await byHandId(orderId, { goods: one(lamp) });
        await after(orderId, lamp);

        const response = await reverse(orderId, noteId, bearer);

        expect(refusalOf(response)).toEqual([409, expect.stringContaining('This note cannot')]);
        expect(await rowOfNote(orderId, noteId, bearer)).toMatchObject({ reversible: false });
    });

    it('refuses the refund’s own note, and the note by hand once its invoice was replaced', async () => {
        const { orderId, lamp } = await threeLamps();
        const { bearer } = await authenticateAs('admin');
        const hand = await byHand(orderId, { goods: one(lamp) });
        await returned(orderId, one(lamp), '122.00');
        const [, fromRefund] = await invoicingRepository.findCreditNotesByOrderId(orderId);

        const refundNote = await reverse(orderId, String(fromRefund._id), bearer);
        await corrected(orderId);
        const replaced = await reverse(orderId, String(hand._id), bearer);

        expect([refundNote.status, replaced.status]).toEqual([409, 409]);
        expect(await invoicingRepository.findDebitNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('recounts inside its transaction: of two reversals that each make the other needless, one goes through', async () => {
        const { orderId, lamp } = await threeLamps();
        const { bearer } = await authenticateAs('admin');
        const first = await byHandId(orderId, { goods: one(lamp) });
        const second = await byHandId(orderId, { goods: one(lamp) });
        await returned(orderId, one(lamp), '122.00');
        await insertSettledReturn({ orderId, lines: one(lamp) });
        const real = returnService.unitsBackOf;
        const others: number[] = [];
        // The first read is the first reversal's own: the other one runs to its end before it answers.
        jest.spyOn(returnService, 'unitsBackOf').mockImplementationOnce(async (id) => {
            const other = await reverse(orderId, second, bearer);
            others.push(other.status);
            return real(id);
        });

        const response = await reverse(orderId, first, bearer);

        expect([others, response.status]).toEqual([[201], 409]);
        expect(await invoicingRepository.findDebitNotesByOrderId(orderId)).toHaveLength(1);
    });
});

/** Neither the row nor the route offers it, and nothing was written. */
const expectRefusedForGood = async (orderId: string, noteId: string, bearer: string) => {
    const response = await reverse(orderId, noteId, bearer);

    expect(refusalOf(response)).toEqual([409, expect.stringContaining('the whole payment')]);
    expect(await rowOfNote(orderId, noteId, bearer)).toMatchObject({ reversible: false });
    expect(await invoicingRepository.findDebitNotesByOrderId(orderId)).toHaveLength(0);
};

describe('no reversal once the whole payment is back', () => {
    it.each([
        ['at once', ['160.00']],
        ['as 100.00 and 60.00', ['100.00', '60.00']]
    ])('refuses goodwill after everything was refunded %s', async (_case, amounts) => {
        const { orderId } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const note = await byHand(orderId, { goodwillAmount: '20.00' });
        for (const amount of amounts) await refund(orderId, amount);

        await expectRefusedForGood(orderId, String(note._id), bearer);
        expect(await hasCreditLeft(orderId)).toBe(false);
    });

    it('refuses a book by hand once every good was returned', async () => {
        const { orderId, lamp, book } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const note = await byHand(orderId, { goods: one(book) });
        await returned(orderId, one(book), '15.00');
        await returned(
            orderId,
            [
                { productId: lamp, quantity: 1 },
                { productId: book, quantity: 3 }
            ],
            '145.00'
        );

        await expectRefusedForGood(orderId, String(note._id), bearer);
    });

    it.each([
        ['opened and not yet settled', openRefundOn],
        ['sent back by the bank after it settled', bouncedRefundOn]
    ])('counts a refund of everything %s', async (_case, leave) => {
        const { orderId } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const note = await byHand(orderId, { goodwillAmount: '20.00' });
        await leave(orderId, '160.00');

        await expectRefusedForGood(orderId, String(note._id), bearer);
    });
});

describe('what is issued again after a reversal', () => {
    it.each([
        [
            'the lamp by hand, the lamp returned: 40.00 of goodwill',
            { goods: 'lamp' },
            ['lamp', '100.00'],
            { goodwillAmount: '40.00' },
            '60.00'
        ],
        [
            '150.00 goodwill, a book returned: 5.00 of goodwill',
            { goodwillAmount: '150.00' },
            ['book', '15.00'],
            { goodwillAmount: '5.00' },
            '145.00'
        ],
        [
            '160.00 goodwill, the lamp returned: the lamp as goods',
            { goodwillAmount: '160.00' },
            ['lamp', '100.00'],
            { goods: 'lamp' },
            '60.00'
        ]
    ] as const)(
        'leaves the right amount: %s',
        async (_case, credit, [back, amount], again, left) => {
            const order = await paidOrder();
            const { orderId } = order;
            const { bearer } = await authenticateAs('admin');
            const asked = (body: { goods?: 'lamp'; goodwillAmount?: string }) =>
                body.goods
                    ? { goods: one(order[body.goods]) }
                    : { goodwillAmount: body.goodwillAmount };
            const note = await byHand(orderId, asked(credit));
            await returned(orderId, one(order[back]), amount);

            const response = await reverse(orderId, String(note._id), bearer);
            const reissued = await noteThroughRoute(orderId, bearer, asked(again));

            expect([response.status, reissued.status]).toEqual([201, 201]);
            expect(await leftOn(orderId)).toMatchObject({ gross: left });
        }
    );

    it('keeps the lamp’s VAT when it is issued again as goods', async () => {
        const { orderId, lamp } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const note = await byHand(orderId, { goodwillAmount: '160.00' });
        await returned(orderId, one(lamp), '100.00');

        await reverse(orderId, String(note._id), bearer);
        await noteThroughRoute(orderId, bearer, { goods: one(lamp) });

        expect(await leftOn(orderId)).toEqual({ gross: '60.00', vat: '5.45' });
    });

    it('two goodwill notes and the lamp returned: one reversed, then 20.00 of goodwill', async () => {
        const { orderId, lamp } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const first = await byHand(orderId, { goodwillAmount: '80.00' });
        await byHand(orderId, { goodwillAmount: '80.00' });
        await returned(orderId, one(lamp), '100.00');

        const response = await reverse(orderId, String(first._id), bearer);
        const reissued = await noteThroughRoute(orderId, bearer, { goodwillAmount: '20.00' });

        expect([response.status, reissued.status]).toEqual([201, 201]);
        expect(await leftOn(orderId)).toMatchObject({ gross: '60.00' });
    });

    it('lists no book the invoice has no unit of, and the amount instead', async () => {
        const { orderId, lamp, book } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        await byHand(orderId, { goods: [{ productId: book, quantity: 4 }] });
        const note = await byHand(orderId, { goodwillAmount: '100.00' });
        await returned(orderId, one(book), '15.00');
        await returned(orderId, one(lamp), '100.00');
        const noteId = String(note._id);

        expect(await rowOfNote(orderId, noteId, bearer)).toMatchObject({
            issueAgain: [],
            issueAgainAmount: '55.00'
        });
        const response = await reverse(orderId, noteId, bearer);
        const asBook = await noteThroughRoute(orderId, bearer, { goods: one(book) });
        const asAmount = await noteThroughRoute(orderId, bearer, { goodwillAmount: '55.00' });

        expect([response.status, asBook.status, asAmount.status]).toEqual([201, 422, 201]);
        expect(asBook.body.errors[0].details?.field).toBe('goods');
        expect(await leftOn(orderId)).toMatchObject({ gross: '45.00' });
    });

    it('lists a returned lamp once: what it says can be issued, and then nothing more is offered', async () => {
        const { orderId, productIds } = await paidOrderOf([
            { price: '122.00', taxClass: 'standard', quantity: 4 }
        ]);
        const [lamp] = productIds;
        const lamps = (quantity: number) => [{ productId: lamp, quantity }];
        const { bearer } = await authenticateAs('admin');
        const noteId = await byHandId(orderId, { goods: lamps(3) });
        await returned(orderId, lamps(2), '244.00');
        // The invoice has no room left, so this refund gets no note.
        await returned(orderId, lamps(1), '122.00');

        expect(await rowOfNote(orderId, noteId, bearer)).toMatchObject({
            issueAgain: [{ quantity: 1 }],
            issueAgainAmount: '122.00'
        });
        const response = await reverse(orderId, noteId, bearer);
        const asLamp = await noteThroughRoute(orderId, bearer, { goods: lamps(1) });
        const asAmount = await noteThroughRoute(orderId, bearer, { goodwillAmount: '122.00' });

        expect([response.status, asLamp.status, asAmount.status]).toEqual([201, 201, 201]);
        expect(await leftOn(orderId)).toMatchObject({ gross: '122.00' });
        expect(await rowOfNote(orderId, asLamp.body.id, bearer)).toMatchObject({
            reversible: false
        });
    });
});

describe('a refund whose note is still on its way', () => {
    it('refuses while a settled refund has no note and something is left', async () => {
        const { orderId } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const note = await byHand(orderId, { goodwillAmount: '20.00' });
        await settledRefundOn(orderId, '20.00');

        const response = await reverse(orderId, String(note._id), bearer);

        expect(refusalOf(response)).toEqual([409, expect.stringContaining('still on its way')]);
    });

    it('stops at the first debit note: a later note by hand can still be reversed', async () => {
        const { orderId, lamp } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const note = await byHand(orderId, { goodwillAmount: '160.00' });
        await returned(orderId, one(lamp), '100.00');
        await reverse(orderId, String(note._id), bearer);
        await byHand(orderId, { goods: one(lamp) });
        const later = await byHandId(orderId, { goodwillAmount: '10.00' });

        expect(await rowOfNote(orderId, later, bearer)).toMatchObject({ reversible: true });
        expect(await reverse(orderId, later, bearer)).toHaveProperty('status', 201);
    });
});

describe('what the reversal reads of an order whose invoice was replaced, or a note reversed', () => {
    it('does not take a refund noted on the replaced invoice as one still on its way', async () => {
        const { orderId, lamp } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        await returned(orderId, one(lamp), '100.00');
        await corrected(orderId);
        const noteId = await byHandId(orderId, { goodwillAmount: '20.00' });

        expect(await rowOfNote(orderId, noteId, bearer)).toMatchObject({ reversible: true });
        expect(await reverse(orderId, noteId, bearer)).toHaveProperty('status', 201);
    });

    it('finds something left on the live invoice whatever the replaced one had credited', async () => {
        const { orderId } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        await corrected(orderId);
        const noteId = await byHandId(orderId, { goodwillAmount: '20.00' });
        await settledRefundOn(orderId, '20.00');

        const response = await reverse(orderId, noteId, bearer);

        expect(refusalOf(response)).toEqual([409, expect.stringContaining('still on its way')]);
    });

    it('asks nothing about VAT for the money a refund’s note moved on the replaced invoice', async () => {
        const { orderId, productIds } = await paidOrderOf([
            { price: '100.00', taxClass: 'standard', quantity: 1 },
            { price: '15.00', taxClass: 'reduced', quantity: 10 }
        ]);
        const [lamp] = productIds;
        const { bearer } = await authenticateAs('admin');
        await byHand(orderId, { goodwillAmount: '50.00' });
        await returned(orderId, one(lamp), '100.00');
        await corrected(orderId);
        const noteId = await byHandId(orderId, { goodwillAmount: '20.00' });

        expect(await rowOfNote(orderId, noteId, bearer)).toMatchObject({
            issueAgain: [],
            issueAgainAmount: '0.00',
            accountantFirst: ['other_notes']
        });
    });

    it('refuses a refund’s own note on an order where no note by hand stands', async () => {
        const { orderId, lamp } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        await returned(orderId, one(lamp), '100.00');
        const [fromRefund] = await invoicingRepository.findCreditNotesByOrderId(orderId);

        const response = await reverse(orderId, String(fromRefund._id), bearer);

        expect(response).toHaveProperty('status', 409);
        expect(await invoicingRepository.findDebitNotesByOrderId(orderId)).toEqual([]);
    });

    it('offers nothing on a note already reversed, while another by hand stands', async () => {
        const { orderId } = await paidOrder();
        const { bearer } = await authenticateAs('admin');
        const noteId = await byHandId(orderId, { goodwillAmount: '20.00' });
        await byHand(orderId, { goodwillAmount: '20.00' });
        await reverse(orderId, noteId, bearer);

        const row = await rowOfNote(orderId, noteId, bearer);

        expect(row).toMatchObject({ reversible: false });
        expect(row).not.toHaveProperty('issueAgainAmount');
    });
});
