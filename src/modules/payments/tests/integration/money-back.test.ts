/**
 * @module
 * `paymentService.moneyBackOn` — whether the whole of an order's payment is back, and whether a lost
 * dispute left money with the bank. Read off the payment row: a refund counts from the moment it is
 * opened.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { MISSING_ID } from '@tests/ids';
import { createUser } from '@modules/users/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { inventoryService } from '@modules/inventory';
import { resetDomainEvents } from '@kernel/events';
import { settleOutboxNudges } from '@kernel/outbox';
import { paymentService } from '@modules/payments/services';
import paymentsModule from '@modules/payments/module';
import { registerCheckoutModules } from '@tests/checkout-modules';
import {
    bouncedRefundOn,
    loseChargeback,
    openRefundOn,
    payByCard,
    refundPastPaid,
    settledRefundOn
} from '../factories';

setupTestDb();
beforeEach(() => registerCheckoutModules([paymentsModule]));
afterEach(() => resetDomainEvents());

/** A customer who paid 100.00 by card; the order's id. */
const paidOrder = async () => {
    const user = await createUser();
    const product = await createProduct({ price: '50.00', onHand: 10 });
    const order = await createOrder(user, [toOrderItem(product, 2)]);
    await inventoryService.reserveForOrder(String(order._id), [
        { productId: String(product._id), quantity: 2 }
    ]);
    await payByCard(order, user);
    await settleOutboxNudges();
    return String(order._id);
};

describe('paymentService.moneyBackOn', () => {
    it.each([
        ['a refund of everything, opened and not yet answered', openRefundOn],
        ['a refund of everything, settled', settledRefundOn],
        ['a refund of everything the bank sent back after it settled', bouncedRefundOn]
    ])('counts the whole payment as back after %s', async (_case, leave) => {
        const orderId = await paidOrder();
        await leave(orderId, '100.00');

        expect(await paymentService.moneyBackOn(orderId)).toEqual({
            whole: true,
            bankKept: false
        });
    });

    it('counts it as back past what was paid', async () => {
        const orderId = await paidOrder();
        await refundPastPaid(orderId);

        expect(await paymentService.moneyBackOn(orderId)).toMatchObject({ whole: true });
    });

    it('does not after a refund of a part', async () => {
        const orderId = await paidOrder();
        await settledRefundOn(orderId, '99.99');

        expect(await paymentService.moneyBackOn(orderId)).toEqual({
            whole: false,
            bankKept: false
        });
    });

    it('says a bank kept money after a lost chargeback, without counting it as back', async () => {
        const orderId = await paidOrder();
        await loseChargeback(orderId, '100.00');

        expect(await paymentService.moneyBackOn(orderId)).toEqual({
            whole: false,
            bankKept: true
        });
    });

    it('says neither of an order with no payment', async () => {
        expect(await paymentService.moneyBackOn(MISSING_ID)).toEqual({
            whole: false,
            bankKept: false
        });
    });
});
