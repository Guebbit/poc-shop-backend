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
import { observePort } from '@tests/ports';
import * as auditPort from '@infrastructure/observability/audit';
import { outboxEventModel } from '@kernel/outbox';
import { invoicingRepository } from '../../repository';
import { invoicingAuditActions } from '../../audit';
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

        await fix(orderId, bearer, { productId, category: 'E', reasonKey: 'art_10' });

        const reissued = await invoicingRepository.findInvoiceByOrderId(orderId);
        expect(reissued?.stampDuty?.amount).toBe('2.00');
        const rows = await outboxEventModel.find({ name: 'invoicing.stamp_outside_sdi' }).lean();
        expect(rows.map((row) => row.payload)).toContainEqual(
            expect.objectContaining({ documentId: String(reissued?._id) })
        );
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
