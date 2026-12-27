/**
 * @module
 * The "Possible double credit" to-do with the real modules together: opened by the refund that
 * follows a note by hand, and closed by the refund that completes the payment.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { asAdmin, callerContextAs } from '@tests/callers';
import { setEnvironment } from '@tests/environment';
import { enqueueEmail } from '@infrastructure/adapters/mailer';
import { resetDomainEvents } from '@kernel/events';
import { outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import { registerModules } from '@kernel/registry';
import {
    buyer,
    issueCreditByHand,
    seedInvoicingSetting,
    waitForInvoice
} from '@modules/invoicing/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { payByCard, refundOrderPayment } from '@modules/payments/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import { findAllTasks } from '@modules/tasks/tests/factories';
import { seedStartingRates } from '@modules/tax-rules/tests/factories';
import { TaskReason, TaskResolution, TaskStatus } from '@types';
import { enabledModules } from '../../../../modules';

// The queue, not the mail: opening a task tells the staff who work it.
jest.mock('@infrastructure/adapters/mailer', () => ({
    __esModule: true,
    enqueueEmail: jest.fn()
}));

setupTestDb();
beforeEach(seedStartingRates);
beforeEach(seedInvoicingSetting);

beforeEach(() => {
    jest.mocked(enqueueEmail).mockResolvedValue(undefined);
    setEnvironment({ NODE_SUPPORT_EMAIL: 'desk@example.com', NODE_LEGAL_COUNTRY: 'IT' });
    resetDomainEvents();
    registerModules(enabledModules);
});

afterEach(() => resetDomainEvents());

/** Staff refund `amount` of the order with no goods named. */
const refund = async (orderId: string, amount: string) => {
    const answer = await refundOrderPayment(orderId, asAdmin(), callerContextAs('admin'), {
        amount
    });
    expect(answer.success).toBe(true);
    await settleOutboxNudges();
};

/** The credit-note reviews only: a paid order also opens to-dos of its own. */
const creditReviews = () =>
    findAllTasks().then((tasks) =>
        tasks.filter(({ review }) =>
            [TaskReason.credited_twice, TaskReason.credit_note_short].some(
                (reason) => reason === review?.reason
            )
        )
    );

describe('the double-credit review', () => {
    it('opens on the refund after goodwill, and closes on the refund that completes the payment', async () => {
        const user = await buyer();
        const lamp = await createProduct({ price: '100.00', taxClass: 'standard' });
        const order = await createOrder(user, [toOrderItem(lamp, 1)]);
        const orderId = String(order._id);
        await payByCard(order, user);
        await settleOutboxNudges();
        await waitForInvoice(orderId);
        const goodwill = await issueCreditByHand(
            orderId,
            { reason: 'Sorry', goodwillAmount: '20.00' },
            callerContextAs('admin')
        );
        expect(goodwill.success).toBe(true);

        await refund(orderId, '60.00');

        const opened = await creditReviews();
        expect(opened.map((task) => [task.review?.reason, task.status])).toEqual([
            [TaskReason.credited_twice, TaskStatus.new]
        ]);

        await refund(orderId, '40.00');

        const after = await creditReviews();
        expect(after.map((task) => [task.review?.reason, task.resolution])).toEqual([
            [TaskReason.credited_twice, TaskResolution.cleared]
        ]);
        await expect(
            outboxEventModel.countDocuments({ name: 'invoicing.credit_note_short' })
        ).resolves.toBe(0);
    });
});
