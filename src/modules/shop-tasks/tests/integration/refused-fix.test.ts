/**
 * @module
 * A refused VAT category fix, driven over real HTTP: the review it asks for is open as soon as the
 * relay the request woke has run, with no sweep and no manual relay.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs } from '@tests/http';
import { settleOutboxNudges } from '@kernel/outbox';
import { markPaid } from '@modules/orders/friends/payments';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { seedStartingRates, seedStartingRules } from '@modules/tax-rules/tests/factories';
import { findAllTasks } from '@modules/tasks/tests/factories';
import { buyer, seedInvoicingSetting, waitForInvoice } from '@modules/invoicing/tests/factories';
import { TaskReason } from '@types';

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedStartingRules);
beforeEach(seedInvoicingSetting);

describe('POST /orders/{id}/invoice/line-category refused', () => {
    it('has its review open without waiting for the sweep', async () => {
        const user = await buyer();
        const lamp = await createProduct({ price: '122.00' });
        const order = await createOrder(user, [toOrderItem(lamp, 1)]);
        const orderId = String(order._id);
        await markPaid(orderId, undefined, new Date());
        await waitForInvoice(orderId);
        const { bearer } = await authenticateAs('admin');
        const note = await api()
            .post(`/orders/${orderId}/credit-notes`)
            .set('Authorization', bearer)
            .send({ reason: 'Late parcel', goodwillAmount: '5.00' });
        expect(note.status).toBe(201);
        await settleOutboxNudges();

        const response = await api()
            .post(`/orders/${orderId}/invoice/line-category`)
            .set('Authorization', bearer)
            .send({ productId: String(lamp._id), category: 'Z' });
        await settleOutboxNudges();

        expect(response.status).toBe(409);
        const tasks = await findAllTasks();
        expect(tasks.map((task) => task.review?.reason)).toContain(
            TaskReason.line_category_blocked
        );
    });
});
