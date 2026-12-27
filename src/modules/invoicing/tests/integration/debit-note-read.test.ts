/**
 * @module
 * `GET /orders/{id}/debit-notes` and `/{debitNoteId}`: the credit notes' twins. The owner and the staff who read payments
 * list and download a debit note; the warehouse, which packs the order but may not read the money, sees none; a stranger sees the
 * order's own 404; a staff download is audited and the owner's is not.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs, authenticateAsRole } from '@tests/http';
import { callerContextAs } from '@tests/callers';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { createUser, PLAIN_PASSWORD } from '@modules/users/tests/factories';
import { auditLogger } from '@infrastructure/adapters/logger';
import { emptyFileSandbox } from '@tests/file-sandbox';
import { invoicingRepository } from '../../repository';
import { issueCreditByHand } from '../../services/credit-by-hand';
import { reverseCreditNote } from '../../services/reverse-credit-note';
import { seedInvoicingSetting, waitForInvoice } from '../factories';

jest.mock('@modules/browser', () => ({
    renderHtmlToPdf: jest.fn().mockResolvedValue(Buffer.from('pdf'))
}));

setupTestDb();
beforeEach(seedInvoicingSetting);
afterEach(emptyFileSandbox);

/** A paid, invoiced order of the signed-in owner, with a goodwill note reversed by a debit note. */
const reversedOrder = async () => {
    const owner = await authenticateAs('user');
    const product = await createProduct({ price: '25.00' });
    const order = await createOrder(owner.user, [toOrderItem(product, 1)]);
    const orderId = String(order._id);
    await markPaid(orderId, undefined, new Date());
    await waitForInvoice(orderId);
    const admin = callerContextAs('admin');
    const goodwill = await issueCreditByHand(
        orderId,
        { reason: 'Late parcel', goodwillAmount: '5.00' },
        admin
    );
    if (!goodwill.success) throw new Error('the goodwill note was refused');
    await reverseCreditNote(orderId, String(goodwill.data._id), admin);
    const [debit] = await invoicingRepository.findDebitNotesByOrderId(orderId);
    return { orderId, owner, debitNoteId: String(debit._id), number: debit.number };
};

describe('GET /orders/{id}/debit-notes', () => {
    it('lists the debit note to its owner, with the credit note it cancels', async () => {
        const { orderId, owner, debitNoteId, number } = await reversedOrder();
        const [note] = await invoicingRepository.findCreditNotesByOrderId(orderId);

        const response = await api()
            .get(`/orders/${orderId}/debit-notes`)
            .set('Authorization', owner.bearer);

        expect(response.status).toBe(200);
        expect(response.body.items).toEqual([
            expect.objectContaining({
                id: debitNoteId,
                kind: 'debit_note',
                number,
                grandTotal: '5.00',
                creditNoteId: String(note._id),
                creditNoteNumber: note.number
            })
        ]);
    });

    it('lists none to the warehouse, which may not read the money, and all to the support desk', async () => {
        const { orderId } = await reversedOrder();
        const warehouse = await authenticateAsRole('warehouse');
        const support = await authenticateAsRole('support');

        const closed = await api()
            .get(`/orders/${orderId}/debit-notes`)
            .set('Authorization', warehouse.bearer);
        const open = await api()
            .get(`/orders/${orderId}/debit-notes`)
            .set('Authorization', support.bearer);

        expect(closed.body).toEqual({ items: [] });
        expect(open.body.items).toHaveLength(1);
    });

    it('answers a stranger the order’s own 404', async () => {
        const { orderId } = await reversedOrder();
        const stranger = await createUser({
            email: 'stranger@example.com',
            verifiedAt: new Date()
        });
        const login = await api()
            .post('/account/login')
            .send({ email: stranger.email, password: PLAIN_PASSWORD });

        const response = await api()
            .get(`/orders/${orderId}/debit-notes`)
            .set('Authorization', `Bearer ${String(login.body.token)}`);

        expect(response.status).toBe(404);
    });
});

describe('GET /orders/{id}/debit-notes/{debitNoteId}', () => {
    it('serves the owner a private, uncached PDF named debit-note-<number>.pdf', async () => {
        const { orderId, owner, debitNoteId, number } = await reversedOrder();

        const response = await api()
            .get(`/orders/${orderId}/debit-notes/${debitNoteId}`)
            .set('Authorization', owner.bearer);

        expect(response.status).toBe(200);
        expect(response.headers['content-type']).toMatch(/application\/pdf/);
        expect(response.headers['cache-control']).toMatch(/private/);
        expect(response.headers['content-disposition']).toBe(
            `inline; filename="debit-note-${number}.pdf"`
        );
    });

    it('answers the warehouse, and the owner naming another order, 404 ORDER_DEBIT_NOTE_NOT_ISSUED', async () => {
        const { orderId, owner, debitNoteId } = await reversedOrder();
        const warehouse = await authenticateAsRole('warehouse');
        const other = await createOrder(owner.user, [toOrderItem(await createProduct(), 1)]);

        const closed = await api()
            .get(`/orders/${orderId}/debit-notes/${debitNoteId}`)
            .set('Authorization', warehouse.bearer);
        const foreign = await api()
            .get(`/orders/${String(other._id)}/debit-notes/${debitNoteId}`)
            .set('Authorization', owner.bearer);

        expect([closed.status, foreign.status]).toEqual([404, 404]);
        expect(closed.body.errors[0].code).toBe('ORDER_DEBIT_NOTE_NOT_ISSUED');
        expect(foreign.body.errors[0].code).toBe('ORDER_DEBIT_NOTE_NOT_ISSUED');
    });

    it("records an admin's download, and not the owner's own", async () => {
        const { orderId, owner, debitNoteId } = await reversedOrder();
        const admin = await authenticateAs('admin');
        const url = `/orders/${orderId}/debit-notes/${debitNoteId}`;
        const auditSpy = jest.spyOn(auditLogger, 'log').mockImplementation(() => auditLogger);
        const viewed = () =>
            auditSpy.mock.calls
                .map((call) => call[2] as { action?: string; targetId?: string })
                .filter((entry) => entry.action === 'admin.debit_note.viewed')
                .map((entry) => entry.targetId);

        await api().get(url).set('Authorization', owner.bearer);
        expect(viewed()).toEqual([]);

        await api().get(url).set('Authorization', admin.bearer);
        expect(viewed()).toEqual([debitNoteId]);
        auditSpy.mockRestore();
    });
});
