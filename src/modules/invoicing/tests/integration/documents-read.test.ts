/**
 * @module
 * `GET /orders/{id}/documents` and `/{documentId}` — the staff read of every fiscal document of an
 * order: invoices, credit notes, sale and credit records, in the order they were issued.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs } from '@tests/http';
import { MISSING_ID } from '@tests/ids';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { seedStartingRates } from '@modules/tax-rules/tests/factories';
import { invoicingRepository } from '../../repository';
import { issueCreditNote, seedInvoicingSetting, waitForInvoice, buyer } from '../factories';

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedInvoicingSetting);

/** A paid, invoiced order with one partial credit note. */
const invoicedWithNote = async () => {
    const user = await buyer();
    const lamp = await createProduct({ price: '25.00' });
    const order = await createOrder(user, [toOrderItem(lamp, 2)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    const invoice = await waitForInvoice(orderId);
    await issueCreditNote({
        orderId,
        refundId: 'refund-1',
        paymentId: 'payment-1',
        amount: '10.00',
        full: false
    });
    return { orderId, invoice };
};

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
});
