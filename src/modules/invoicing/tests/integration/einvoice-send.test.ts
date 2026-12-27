/**
 * @module
 * Delivering a fiscal document to the e-invoice network: the sweep sends what was never handed
 * over and asks about what the network has not decided; a rejection opens its to-do event; staff
 * send a never-issued invoice again, with the same number and date. The `pdf` provider sends nothing.
 */
import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs } from '@tests/http';
import { setEnvironment } from '@tests/environment';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { seedStartingRates } from '@modules/tax-rules/tests/factories';
import { outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import { observePort } from '@tests/ports';
import * as auditPort from '@infrastructure/observability/audit';
import {
    resetFakeEInvoice,
    setFakeEInvoiceOutcome
} from '@scenarios/support/doubles/invoicing/fake';
import { invoicingRepository } from '../../repository';
import { invoicingAuditActions } from '../../audit';
import { sweepTransmissions } from '../../services/transmission';
import { issueCreditNote, seedInvoicingSetting, waitForInvoice, buyer } from '../factories';

jest.mock('@infrastructure/observability/audit', () =>
    jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()
);

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedInvoicingSetting);
afterEach(resetFakeEInvoice);

/** A paid, invoiced order under the given provider. */
const invoiced = async (provider: 'fake' | 'pdf') => {
    setEnvironment({ NODE_EINVOICING_PROVIDER: provider });
    const user = await buyer();
    const lamp = await createProduct({ price: '25.00' });
    const order = await createOrder(user, [toOrderItem(lamp, 1)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    const invoice = await waitForInvoice(orderId);
    return { orderId, invoice };
};

/** The order's invoice, read fresh from the store. */
const reload = (orderId: string) => invoicingRepository.findInvoiceByOrderId(orderId);

/** The e-invoice state of the order's invoice, read fresh from the store. */
const transmissionOf = (orderId: string) =>
    reload(orderId).then((invoice) => invoice?.transmission);

/** Press "Send again" on a document, as the bearer. */
const send = (orderId: string, documentId: string, bearer: string) =>
    api()
        .post(`/orders/${orderId}/documents/${documentId}/send`)
        .set('Authorization', bearer)
        .set('Idempotency-Key', crypto.randomUUID());

describe('the e-invoice sweep', () => {
    it('sends an issued invoice to the network, which accepts it', async () => {
        const { orderId, invoice } = await invoiced('fake');
        expect(invoice.transmission).toMatchObject({ status: 'pending', attempts: 0 });

        await sweepTransmissions();

        expect(await transmissionOf(orderId)).toMatchObject({
            status: 'accepted',
            attempts: 1
        });
    });

    it('keeps asking about a document the network has not decided, and retries nothing it has accepted', async () => {
        const { orderId, invoice } = await invoiced('fake');
        setFakeEInvoiceOutcome(String(invoice._id), { status: 'pending', networkId: 'net-1' });

        await sweepTransmissions();
        await sweepTransmissions();

        const pending = await reload(orderId);
        expect(pending?.transmission).toMatchObject({ status: 'pending', networkId: 'net-1' });
        expect(pending?.transmission?.attempts).toBe(2);

        setFakeEInvoiceOutcome(String(invoice._id), { status: 'accepted', networkId: 'net-1' });
        await sweepTransmissions();
        const { checked } = await sweepTransmissions();

        const after = await transmissionOf(orderId);
        expect(after?.status).toBe('accepted');
        expect(checked).toBe(0);
    });

    it('sends a debit note the network has not seen, and the network accepts it', async () => {
        const { orderId } = await invoiced('fake');
        const { bearer } = await authenticateAs('admin');
        const goodwill = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Late parcel', goodwillAmount: '5.00' });
        await api()
            .post(`/orders/${orderId}/credit-notes/${String(goodwill.body.id)}/reverse`)
            .set('Authorization', bearer);
        const [debit] = await invoicingRepository.findDebitNotesByOrderId(orderId);
        expect(debit.transmission).toMatchObject({ status: 'pending', attempts: 0 });

        await sweepTransmissions();

        const [sent] = await invoicingRepository.findDebitNotesByOrderId(orderId);
        expect(sent.transmission).toMatchObject({ status: 'accepted', attempts: 1 });
    });

    it('leaves a pdf-provider invoice not sent, and looks at nothing', async () => {
        const { orderId, invoice } = await invoiced('pdf');

        const { checked } = await sweepTransmissions();

        expect(invoice.transmission).toMatchObject({ status: 'not_sent' });
        expect(checked).toBe(0);
        const after = await transmissionOf(orderId);
        expect(after?.status).toBe('not_sent');
    });

    it('writes `einvoice_rejected` with the kind when the network rejects the document', async () => {
        const { orderId, invoice } = await invoiced('fake');
        setFakeEInvoiceOutcome(String(invoice._id), {
            status: 'rejected',
            rejectionKind: 'never_issued',
            rejectionReason: 'bad address'
        });
        // The payment's own relay pass has to be over, or it could publish the row asserted below.
        await settleOutboxNudges();

        await sweepTransmissions();
        await settleOutboxNudges();

        expect(await transmissionOf(orderId)).toMatchObject({ status: 'rejected' });
        const rows = await outboxEventModel.find({ name: 'invoicing.einvoice_rejected' }).lean();
        expect(rows.map((row) => [row.payload, row.status])).toContainEqual([
            expect.objectContaining({
                documentId: String(invoice._id),
                rejection: 'never_issued',
                reason: 'bad address'
            }),
            'published'
        ]);
    });
});

describe('POST /orders/{id}/documents/{documentId}/send', () => {
    it('sends a never-issued invoice again, keeping its number and date', async () => {
        const { orderId, invoice } = await invoiced('fake');
        setFakeEInvoiceOutcome(String(invoice._id), {
            status: 'rejected',
            rejectionKind: 'never_issued'
        });
        await sweepTransmissions();
        resetFakeEInvoice();
        const { bearer } = await authenticateAs('admin');

        const response = await send(orderId, String(invoice._id), bearer);

        expect(response.status).toBe(200);
        expect(response.body.transmission.status).toBe('accepted');
        const again = await reload(orderId);
        expect(String(again?._id)).toBe(String(invoice._id));
        expect([again?.number, again?.issuedAt]).toEqual([invoice.number, invoice.issuedAt]);
    });

    it('audits a credit note sent again as a credit note, not as an invoice', async () => {
        const { orderId } = await invoiced('fake');
        const note = await issueCreditNote({
            orderId,
            refundId: 'refund-1',
            paymentId: 'payment-1',
            amount: '10.00',
            full: false
        });
        setFakeEInvoiceOutcome(String(note?._id), {
            status: 'rejected',
            rejectionKind: 'never_issued'
        });
        await sweepTransmissions();
        resetFakeEInvoice();
        const { bearer } = await authenticateAs('admin');
        const auditSpy = observePort(auditPort.emitAuditEvent);

        const response = await send(orderId, String(note?._id), bearer);

        expect(response.status).toBe(200);
        const rows = auditSpy.mock.calls
            .map(([entry]) => entry)
            .filter((entry) => entry.action === invoicingAuditActions.ADMIN_DOCUMENT_SENT);
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ targetType: 'credit_note', targetId: String(note?._id) });
    });

    it('answers 409 for a document that is not a rejected, never-issued one', async () => {
        const { orderId, invoice } = await invoiced('fake');
        const { bearer } = await authenticateAs('admin');

        const response = await send(orderId, String(invoice._id), bearer);

        expect(response.status).toBe(409);
        expect(response.body.errors[0].code).toBe('ORDER_DOCUMENT_NOT_SENDABLE');
    });

    it('sends nothing for a buyer’s refusal, which goes the correction path', async () => {
        const { orderId, invoice } = await invoiced('fake');
        setFakeEInvoiceOutcome(String(invoice._id), {
            status: 'rejected',
            rejectionKind: 'refused_by_buyer'
        });
        await sweepTransmissions();
        const { bearer } = await authenticateAs('admin');

        const response = await send(orderId, String(invoice._id), bearer);

        expect(response.status).toBe(409);
    });
});
