/**
 * @module
 * A signed webhook for an intent with no payment here. The provider is asked what became of it:
 * `succeeded` is money with no order and is counted for `PaymentSucceededForUnknownPayment`; any
 * other answer is not. The webhook still answers 204.
 */

import { api } from '@tests/http';
import { setupTestDb } from '@tests/setup-test-db';
import { createUser } from '@modules/users/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { asCustomer } from '@tests/callers';
import { paymentService } from '@modules/payments/services';
import { paymentRepository } from '@modules/payments/repository';
import { paymentModel } from '@modules/payments/model';
import { paymentUnknownSucceededTotal } from '@modules/payments/metrics';
import { fakePaymentProvider, signFakeDelivery } from '@scenarios/support/doubles/payments/fake';
import { logger } from '@infrastructure/adapters/logger';

setupTestDb();

afterEach(() => {
    jest.restoreAllMocks();
});

/**
 * Current value of the counter.
 * @returns the counter's value
 */
const unknownPaid = (): Promise<number> =>
    paymentUnknownSucceededTotal.get().then(({ values }) => values[0]?.value ?? 0);

/**
 * Posts a signed `succeeded` event for `providerRef` to the fake provider's webhook.
 * @param providerRef - the intent the event names
 */
const deliverSucceeded = (providerRef: string) => {
    const { body, headers } = signFakeDelivery({
        id: `evt_${providerRef}`,
        providerRef
    });
    return api()
        .post('/payments/webhook/fake')
        .set('Content-Type', 'application/json')
        .set(headers)
        .send(body);
};

/** An intent paid at the fake provider, then its payment row deleted: what the reaper leaves. */
const paidThenReaped = async () => {
    const user = await createUser();
    const product = await createProduct({ price: '25.00', onHand: 10 });
    const order = await createOrder(user, [toOrderItem(product, 2)]);
    const orderId = String(order._id);
    await paymentService.createIntent(orderId, asCustomer(user.id));
    const payment = await paymentRepository.findByOrderId(orderId);
    const providerRef = String(payment!.providerRef);
    await fakePaymentProvider.confirm(providerRef, 'pm_card_visa');
    await paymentModel.deleteOne({ _id: payment!._id });
    return providerRef;
};

describe('a webhook for an intent we have no payment for', () => {
    it('counts and logs money the provider took, and still answers 204', async () => {
        const providerRef = await paidThenReaped();
        const error = jest.spyOn(logger, 'error');
        const before = await unknownPaid();

        const response = await deliverSucceeded(providerRef);

        expect(response.status).toBe(204);
        expect(await unknownPaid()).toBe(before + 1);
        expect(error).toHaveBeenCalledWith(
            expect.objectContaining({
                providerRef,
                provider: 'fake',
                amountReceived: '50.00',
                currency: 'EUR'
            })
        );
    });

    it('does not count an intent the provider reports open (what the fake says of one it does not know)', async () => {
        const before = await unknownPaid();

        const response = await deliverSucceeded('pi_never_seen');

        expect(response.status).toBe(204);
        expect(await unknownPaid()).toBe(before);
    });

    it('rejects when the provider cannot be asked, so it retries', async () => {
        const providerRef = await paidThenReaped();
        jest.spyOn(fakePaymentProvider, 'retrieve').mockRejectedValueOnce(
            new Error('provider down')
        );
        const before = await unknownPaid();

        const response = await deliverSucceeded(providerRef);

        expect(response.status).toBeGreaterThanOrEqual(500);
        expect(await unknownPaid()).toBe(before);
    });
});
