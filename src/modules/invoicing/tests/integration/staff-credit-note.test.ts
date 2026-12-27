/**
 * @module
 * `POST /orders/{id}/credit-notes` — staff issue a credit note by hand: goods that came back, or a
 * goodwill amount. No money moves here; the note stays inside what each VAT row has left, a request
 * over it is refused, and the door needs a recent re-authentication.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs, staleBearerFor } from '@tests/http';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { seedStartingRates, seedStartingRules } from '@modules/tax-rules/tests/factories';
import { createAdminUser } from '@modules/users/tests/factories';
import { observePort } from '@tests/ports';
import { t } from '@infrastructure/i18n';
import * as auditPort from '@infrastructure/observability/audit';
import { outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import { creditNoteNumberCounterModel } from '../../model';
import { invoicingRepository, invoicingSettingRepository } from '../../repository';
import { invoicingAuditActions } from '../../audit';
import { seedInvoicingSetting, waitForInvoice, buyer } from '../factories';
import { issueCreditNote } from '../../services/issue-credit-note';

jest.mock('@infrastructure/observability/audit', () =>
    jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()
);

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedInvoicingSetting);
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

/** A paid order of `quantity` 25.00 lamps at the standard rate, invoiced. */
const invoicedOrder = async (quantity = 2) => {
    const user = await buyer();
    const lamp = await createProduct({ price: '25.00' });
    const order = await createOrder(user, [toOrderItem(lamp, quantity)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    await waitForInvoice(orderId);
    return { orderId, productId: String(lamp._id) };
};

/** A paid, invoiced order of a 100.00 lamp at the standard rate and a 100.00 book at the reduced one. */
const invoicedTwoRates = async () => {
    const user = await buyer();
    const lamp = await createProduct({ price: '100.00', taxClass: 'standard' });
    const book = await createProduct({ price: '100.00', taxClass: 'reduced' });
    const order = await createOrder(user, [toOrderItem(lamp, 1), toOrderItem(book, 1)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    await waitForInvoice(orderId);
    return { orderId, lampId: String(lamp._id), bookId: String(book._id) };
};

/** From now on a sale gets a sale record instead of an invoice. */
const sellWithSaleRecords = () =>
    invoicingSettingRepository.create({
        consumerInvoicePolicy: 'never',
        askedIds: [],
        stopMark: '9000.00',
        createdAt: new Date(Date.now() + 60_000),
        createdBy: 'test'
    });

/** A promise, and the call that resolves it. */
const gate = () => {
    let release: (() => void) | undefined;
    const opened = new Promise<void>((resolve) => {
        release = resolve;
    });
    return { opened, open: () => release?.() };
};

/**
 * Send the same request twice at one instant: the second is held once its transaction has read the
 * notes, the first runs to its end, then the second goes on. A third read inside a transaction is
 * the second running again, which only a collision of the two writes makes it do.
 *
 * @param post - sends one request
 * @returns the answers, the one that saved first in front, and how often a transaction read the notes
 */
const postAtOnce = async <T>(post: () => PromiseLike<T>) => {
    const real = invoicingRepository.findCreditNotesByInvoiceId;
    const reached = gate();
    const resume = gate();
    let reads = 0;
    jest.spyOn(invoicingRepository, 'findCreditNotesByInvoiceId').mockImplementation(
        async (invoiceId, session) => {
            const notes = await real(invoiceId, session);
            if (session && ++reads === 1) {
                reached.open();
                await resume.opened;
            }
            return notes;
        }
    );
    const second = post().then((response) => response);
    await reached.opened;
    const first = await post();
    resume.open();
    return { responses: [first, await second] as const, reads };
};

/** One unit of a product coming back, asked for by an admin. */
const returnOne = (orderId: string, bearer: string, productId: string) => () =>
    api()
        .post(`/orders/${orderId}/credit-notes`)
        .set('Authorization', bearer)
        .send({ reason: 'Came back', goods: [{ productId, quantity: 1 }] });

describe('POST /orders/{id}/credit-notes', () => {
    it('issues a credit note for returned goods, taking the units back', async () => {
        const { orderId, productId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Came back damaged', goods: [{ productId, quantity: 1 }] });

        expect(response.status).toBe(201);
        expect(response.headers.location).toBe(`/orders/${orderId}/credit-notes`);
        const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(note.kind).toBe('credit_note');
        expect(note.grandTotal).toBe('25.00');
        expect(note.lines[0]).toMatchObject({ returnedUnits: 1 });
    });

    it('puts each returned product on its own line, at the rate it was sold at', async () => {
        const { orderId, lampId, bookId } = await invoicedTwoRates();
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({
                reason: 'Both came back',
                goods: [
                    { productId: lampId, quantity: 1 },
                    { productId: bookId, quantity: 1 }
                ]
            });

        expect(response.status).toBe(201);
        const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(note.grandTotal).toBe('200.00');
        expect(
            note.lines.map((line) => [String(line.productId), line.taxRate, line.returnedUnits])
        ).toEqual(
            expect.arrayContaining([
                [lampId, 0.22, 1],
                [bookId, 0.1, 1]
            ])
        );
        expect(note.lines).toHaveLength(2);
    });

    it('weighs a goodwill note by what each row has left after an earlier one', async () => {
        const { orderId, lampId } = await invoicedTwoRates();
        const { bearer } = await authenticateAs('admin');
        const post = (body: object) =>
            api().post(`/orders/${orderId}/credit-notes`).set('Authorization', bearer).send(body);
        // Takes the whole standard row (100.00) and nothing of the reduced one.
        await post({ reason: 'Lamp back', goods: [{ productId: lampId, quantity: 1 }] });

        const response = await post({ reason: 'Late parcel', goodwillAmount: '30.00' });

        expect(response.status).toBe(201);
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        const goodwill = notes.at(-1);
        expect(goodwill?.grandTotal).toBe('30.00');
        // The standard row is used up, so all of it comes off the reduced row.
        expect(goodwill?.lines.map((line) => [line.taxRate, line.unitPrice])).toEqual([
            [0.1, '30.00']
        ]);
    });

    it('issues a goodwill credit note spread over the invoice’s rows', async () => {
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Late parcel', goodwillAmount: '10.00' });

        expect(response.status).toBe(201);
        const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(note.grandTotal).toBe('10.00');
    });

    it('sends the stamp notice out at once when a stamped note goes abroad outside SdI', async () => {
        await seedStartingRules();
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
        // The payment's own relay pass has to be over, or it could publish the row asserted below.
        await settleOutboxNudges();

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Late parcel', goodwillAmount: '90.00' });
        await settleOutboxNudges();

        expect(response.status).toBe(201);
        const rows = await outboxEventModel
            .find({ name: 'invoicing.stamp_outside_sdi', 'payload.documentKind': 'credit_note' })
            .lean();
        expect(rows.map((row) => row.status)).toEqual(['published']);
    });

    it('refuses a note over what the invoice has left, and writes nothing', async () => {
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Too much', goodwillAmount: '60.00' });

        expect(response.status).toBe(422);
        expect(response.body.errors[0].message).toBe(t('invoicing.credit-over-room'));
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('refuses two units of a product the invoice has one of, though the invoice has the money', async () => {
        const { orderId, lampId } = await invoicedTwoRates();
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Came back', goods: [{ productId: lampId, quantity: 2 }] });

        expect(response.status).toBe(422);
        expect(response.body.errors[0].details.field).toBe('goods');
        expect(response.body.errors[0].message).toBe(t('invoicing.credit-over-units'));
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('refuses the same product named twice in one request when together they pass what the invoice has', async () => {
        const { orderId, lampId } = await invoicedTwoRates();
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({
                reason: 'Came back',
                goods: [
                    { productId: lampId, quantity: 1 },
                    { productId: lampId, quantity: 1 }
                ]
            });

        expect(response.status).toBe(422);
        expect(response.body.errors[0].details.field).toBe('goods');
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('refuses units a first note already took back, and keeps the one note', async () => {
        const { orderId, lampId } = await invoicedTwoRates();
        const { bearer } = await authenticateAs('admin');
        const post = () =>
            api()
                .post(`/orders/${orderId}/credit-notes`)
                .set('Authorization', bearer)
                .send({ reason: 'Came back', goods: [{ productId: lampId, quantity: 1 }] });

        const first = await post();
        const second = await post();

        expect([first.status, second.status]).toEqual([201, 422]);
        expect(second.body.errors[0].details.field).toBe('goods');
        expect(second.body.errors[0].message).toBe(t('invoicing.credit-over-units'));
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes).toHaveLength(1);
        expect(notes[0].lines[0]).toMatchObject({ returnedUnits: 1 });
    });

    it('lets one of two notes for the only lamp through when both are sent at once', async () => {
        const { orderId, lampId } = await invoicedTwoRates();
        const { bearer } = await authenticateAs('admin');

        const { responses, reads } = await postAtOnce(returnOne(orderId, bearer, lampId));

        expect(reads).toBe(3);
        expect(responses.map(({ status }) => status)).toEqual([201, 422]);
        expect(responses[1].body.errors[0].details.field).toBe('goods');
        expect(responses[1].body.errors[0].message).toBe(t('invoicing.credit-over-units'));
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(1);
        expect(await creditNoteNumberCounterModel.find().lean()).toMatchObject([{ seq: 1 }]);
    });

    it('lets one of two credit records for the only lamp through when both are sent at once', async () => {
        await sellWithSaleRecords();
        const { orderId, lampId } = await invoicedTwoRates();
        const { bearer } = await authenticateAs('admin');

        const { responses, reads } = await postAtOnce(returnOne(orderId, bearer, lampId));

        expect(reads).toBe(3);
        expect(responses.map(({ status }) => status)).toEqual([201, 422]);
        expect(responses[1].body.errors[0].message).toBe(t('invoicing.credit-over-units'));
        const sale = await invoicingRepository.findInvoiceByOrderId(orderId);
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes.map((note) => note.returnCode)).toEqual([`${sale?.number}-1`]);
        expect(sale?.returnSequence).toBe(1);
    });

    it('lets two notes for the two lamps bought both through when sent at once', async () => {
        const { orderId, productId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        const { responses, reads } = await postAtOnce(returnOne(orderId, bearer, productId));

        expect(reads).toBe(3);
        expect(responses.map(({ status }) => status)).toEqual([201, 201]);
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(2);
    });

    it('names the units, not the money, when a request is over both', async () => {
        const { orderId, productId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Came back', goods: [{ productId, quantity: 3 }] });

        expect(response.status).toBe(422);
        expect(response.body.errors[0].details.field).toBe('goods');
        expect(response.body.errors[0].message).toBe(t('invoicing.credit-over-units'));
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('still issues a refund’s own note for a unit already credited by hand', async () => {
        const { orderId, lampId } = await invoicedTwoRates();
        const { bearer } = await authenticateAs('admin');
        const byHand = await returnOne(orderId, bearer, lampId)();

        const note = await issueCreditNote({
            orderId,
            refundId: 'refund-after-hand',
            paymentId: 'payment-1',
            amount: '100.00',
            full: false,
            goods: { lines: [{ productId: lampId, quantity: 1 }], shipping: '0.00' }
        });

        expect(byHand.status).toBe(201);
        expect(note?.grandTotal).toBe('100.00');
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(2);
    });

    it('counts a book whose money all moved to the lamp’s rate, and refuses one more', async () => {
        const user = await buyer();
        const lamp = await createProduct({ price: '100.00', taxClass: 'standard' });
        const book = await createProduct({ price: '15.00', taxClass: 'reduced' });
        const order = await createOrder(user, [toOrderItem(lamp, 1), toOrderItem(book, 4)]);
        const orderId = String(order._id);
        await markPaid(orderId, undefined, new Date());
        await waitForInvoice(orderId);
        const { bearer } = await authenticateAs('admin');
        const post = (body: object) =>
            api().post(`/orders/${orderId}/credit-notes`).set('Authorization', bearer).send(body);
        const books = (quantity: number) =>
            post({ reason: 'Came back', goods: [{ productId: String(book._id), quantity }] });
        // The goodwill takes 15.00 of the books' row, so three of them empty it.
        await post({ reason: 'Late parcel', goodwillAmount: '40.00' });
        await books(3);

        const fourth = await books(1);
        const fifth = await books(1);

        expect([fourth.status, fifth.status]).toEqual([201, 422]);
        expect(fifth.body.errors[0].details.field).toBe('goods');
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes).toHaveLength(3);
        expect([notes[2].grandTotal, notes[2].taxTotal, notes[2].netTotal]).toEqual([
            '15.00',
            '2.70',
            '12.30'
        ]);
    });

    it('refuses a free product that comes back alone, and burns no number', async () => {
        const user = await buyer();
        const lamp = await createProduct({ price: '25.00' });
        const sample = await createProduct({ price: '0.00' });
        const order = await createOrder(user, [toOrderItem(lamp, 1), toOrderItem(sample, 1)]);
        const orderId = String(order._id);
        await markPaid(orderId, undefined, new Date());
        await waitForInvoice(orderId);
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Came back', goods: [{ productId: String(sample._id), quantity: 1 }] });

        expect(response.status).toBe(422);
        expect(response.body.errors[0].details.field).toBe('goods');
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
        expect(await creditNoteNumberCounterModel.findOne().lean()).toBeNull();
    });

    it('refuses goods and a goodwill amount together, and neither', async () => {
        const { orderId, productId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const post = (body: object) =>
            api().post(`/orders/${orderId}/credit-notes`).set('Authorization', bearer).send(body);

        const both = await post({
            reason: 'x',
            goodwillAmount: '1.00',
            goods: [{ productId, quantity: 1 }]
        });
        const neither = await post({ reason: 'x' });

        expect([both.status, neither.status]).toEqual([422, 422]);
    });

    it('writes one audit row naming the order and the reason', async () => {
        const auditSpy = observePort(auditPort.emitAuditEvent);
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Late parcel', goodwillAmount: '5.00' });

        const rows = auditSpy.mock.calls
            .map(([entry]) => entry)
            .filter((entry) => entry.action === invoicingAuditActions.ADMIN_CREDIT_NOTE_CREATED);
        expect(rows).toHaveLength(1);
        expect(rows[0].metadata).toEqual({ orderId, reason: 'Late parcel' });
    });

    it('issues one note for the same Idempotency-Key sent twice, and replays the first answer', async () => {
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const key = crypto.randomUUID();
        const send = () =>
            api()
                .post(`/orders/${orderId}/credit-notes`)
                .set('Authorization', bearer)
                .set('Idempotency-Key', key)
                .send({ reason: 'Late parcel', goodwillAmount: '10.00' });

        const first = await send();
        const again = await send();

        expect([first.status, again.status]).toEqual([201, 201]);
        expect(again.headers['idempotent-replayed']).toBe('true');
        expect(again.body).toEqual(first.body);
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(1);
    });

    it('answers a stale session 401 REAUTH_REQUIRED and writes no note', async () => {
        const { orderId } = await invoicedOrder();
        const admin = await createAdminUser();
        const bearer = await staleBearerFor(admin, 'critical');

        const response = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'x', goodwillAmount: '5.00' });

        expect(response.status).toBe(401);
        expect(response.body.errors[0].code).toBe('REAUTH_REQUIRED');
        expect(await invoicingRepository.findCreditNotesByOrderId(orderId)).toHaveLength(0);
    });

    it('lets a goodwill note as large as a reversed one fit again: the debit note gave the room back', async () => {
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');
        const post = (amount: string) =>
            api()
                .post(`/orders/${orderId}/credit-notes`)
                .set('Authorization', bearer)
                .send({ reason: 'Late parcel', goodwillAmount: amount });
        const whole = await post('50.00');
        const over = await post('1.00');
        await api()
            .post(`/orders/${orderId}/credit-notes/${String(whole.body.id)}/reverse`)
            .set('Authorization', bearer);

        const again = await post('50.00');

        expect([whole.status, over.status, again.status]).toEqual([201, 422, 201]);
    });

    it('writes a credit record on an order that has only a sale record', async () => {
        await sellWithSaleRecords();
        const { orderId } = await invoicedOrder();
        const { bearer } = await authenticateAs('admin');

        const first = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Late parcel', goodwillAmount: '5.00' });
        const second = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Late again', goodwillAmount: '5.00' });

        expect([first.status, second.status]).toEqual([201, 201]);
        const sale = await invoicingRepository.findInvoiceByOrderId(orderId);
        const notes = await invoicingRepository.findCreditNotesByOrderId(orderId);
        expect(notes.map((note) => note.kind)).toEqual(['credit_record', 'credit_record']);
        expect(notes.map((note) => note.returnCode)).toEqual([
            `${sale?.number}-1`,
            `${sale?.number}-2`
        ]);
        expect(notes[0].stampDuty).toBeUndefined();
    });
});
