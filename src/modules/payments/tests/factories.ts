/**
 * @module
 * Payments test factories — paying an order by card, and a bank-transfer order as the checkout
 * leaves it, with its transfer payment opened through the module's own door (`order.created`'s listener), so a test that needs
 * "an order waiting for a transfer" gets the reference, the deadline and the `requires_action` row a
 * real one has. Writes past nothing: the helper is the listener, called once.
 */

import { Types } from 'mongoose';
import { withTransaction } from '@infrastructure/runtime/database';
import { asCustomer, testCallerContext } from '@tests/callers';
import { createUser } from '@modules/users/tests/factories';
import type { UserDocument } from '@modules/users';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import type { OrderDocument } from '@modules/orders';
import { PaymentAttentionKind } from '@types';
import type { AuthContext, CallerContext, PaidOutside, PaymentAttentionItem } from '@types';
import { buildReference } from '../domain';
import { paymentService } from '../services';
import { paymentRepository } from '../repository';
import { paymentModel, type PaymentDocument, type RefundRecord } from '../model';
import { HOUR_MS } from '@domain-primitives/time';
import { addMoney, toDecimalString, toMinorUnits } from '@domain-primitives/money';

/**
 * The cancel listener's refund, for a sibling's test that needs a refunded order. Not on
 * `paymentService`: only this module's own `order.canceled` listener runs it in production.
 */
export { refundForOrder } from '../services/refunds';

/**
 * Every row the staff attention list shows, all kinds together, oldest first: a test's one look at
 * the whole list, where the route answers one kind a page.
 */
export const allAttention = (): Promise<{ items: PaymentAttentionItem[] }> =>
    Promise.all(
        Object.values(PaymentAttentionKind).map((kind) =>
            paymentService.listAttention(kind, { pageSize: 100 })
        )
    ).then((pages) => ({
        items: pages
            .flatMap(({ items }) => items)
            .toSorted((a, b) => a.since.localeCompare(b.since))
    }));

/** What a return hands to {@link refundForReturn}; the currency is the test payment's, euro, unless named. */
type ReturnRefundInput = Omit<Parameters<typeof paymentService.openReturnRefund>[1], 'currency'> &
    Partial<Pick<Parameters<typeof paymentService.openReturnRefund>[1], 'currency'>>;

/**
 * What `returns` does for a return's money, in two steps: open the record in a transaction, then
 * send it after the commit. A test that needs "a return's refund" without a whole return.
 *
 * @param orderId - the returned order
 * @param input - the return and the amount
 * @param context - the caller
 * @returns `null` when nothing was owed, else whether the money went back (`settled`) or not (`open`)
 */
export const refundForReturn = (
    orderId: string,
    input: ReturnRefundInput,
    context: CallerContext
): Promise<'settled' | 'open' | null> =>
    withTransaction((session) =>
        paymentService.openReturnRefund(orderId, { currency: 'EUR', ...input }, context, session)
    ).then((opened) =>
        opened ? paymentService.sendOpenedRefund(orderId, opened.refundId, context) : null
    );

/** What a test may pin on {@link transferOrder}. */
export interface TransferOrderOptions {
    /** The buyer; a fresh customer by default. */
    user?: UserDocument;
    /** Unit price of the single line; 20 by default. */
    price?: string;
    /** Hours until the stock hold ends; 168 (a week) by default. */
    holdHours?: number;
}

/**
 * A pending `bank_transfer` order with its transfer payment opened.
 *
 * @param options - the buyer, the price, the hold
 * @returns the order, its payment and the RF reference both carry
 */
export const transferOrder = async (
    options: TransferOrderOptions = {}
): Promise<{ order: OrderDocument; payment: PaymentDocument; reference: string }> => {
    const user = options.user ?? (await createUser());
    const product = await createProduct({ price: options.price ?? '20.00' });
    const id = new Types.ObjectId();
    const order = await createOrder(user, [toOrderItem(product, 1)], {
        id: id.toHexString(),
        paymentMethod: 'bank_transfer',
        payBy: new Date(Date.now() + (options.holdHours ?? 168) * HOUR_MS).toISOString()
    });
    await paymentService.openTransferPayment(id.toHexString());
    const payment = await paymentRepository.findByOrderId(id.toHexString());
    if (!payment) throw new Error('the transfer payment did not open');
    return { order, payment, reference: buildReference(id.toHexString()) };
};

/**
 * Pays `order` by card through the fake provider: the buyer opens an intent, then confirms it with
 * the provider's always-approved test card. Delivery of the settlement's events is after the
 * response — a test that moves the order on settles the outbox itself.
 *
 * @param order - the order to pay
 * @param user - the buyer
 * @throws {Error} when the intent is refused
 */
export const payByCard = async (order: OrderDocument, user: UserDocument): Promise<void> => {
    const buyer = asCustomer(user.id);
    const intent = await paymentService.createIntent(String(order._id), buyer);
    if (!intent.success) throw new Error('intent refused');

    await paymentService.confirmPayment(intent.data.id, 'pm_card_visa', buyer, testCallerContext);
};

/**
 * The operator refund, addressed by ORDER the way a test knows the money: finds the order's
 * payment, then goes through the same door the route does (`paymentService.refundPayment`).
 *
 * @param orderId - the order whose payment is being returned
 * @param authContext - the operator
 * @param context - the operator, as audited
 * @param body - the optional `amount` and `currency`; absent returns everything left
 * @returns the service's answer; a refusal when the order has no payment
 */
export const refundOrderPayment = (
    orderId: string,
    authContext: AuthContext,
    context: CallerContext,
    body?: { amount?: string; currency?: string; paidOutside?: PaidOutside }
) =>
    paymentRepository
        .findByOrderId(orderId)
        .then((payment) =>
            paymentService.refundPayment(
                String(payment?._id ?? orderId),
                authContext,
                context,
                body
            )
        );

/**
 * Leave an order's payment refunded past what was paid, as a refund made in the provider's own
 * dashboard beside one recorded here does: one settled refund of the whole payment, then `excess`
 * more. Written straight to the row; no provider is asked.
 *
 * @param orderId - the order whose payment is over-refunded
 * @param excess - how much past what was paid, as a decimal in the payment's currency
 * @returns the payment's id
 * @throws {Error} when the order has no payment
 */
export const refundPastPaid = async (orderId: string, excess = '5.00'): Promise<string> => {
    const payment = await paymentRepository.findByOrderId(orderId);
    if (!payment) throw new Error(`order ${orderId} has no payment`);
    const { currency } = payment;
    const refund = (amount: string) => ({
        amount,
        currency,
        status: 'succeeded',
        reason: 'external',
        idempotencyKey: `past-paid-${new Types.ObjectId().toHexString()}`,
        settledAt: new Date()
    });
    await paymentModel
        .updateOne(
            { _id: payment._id },
            {
                $set: {
                    amountRefunded: toDecimalString(
                        addMoney(
                            toMinorUnits(payment.amount, currency),
                            toMinorUnits(excess, currency)
                        ),
                        currency
                    )
                },
                $push: { refunds: { $each: [refund(payment.amount), refund(excess)] } }
            }
        )
        .exec();
    return String(payment._id);
};

/**
 * Leave an order's payment with a refund still open and `amount` of it counted as asked back, the
 * way a refund the provider has not answered yet does. Written straight to the row.
 *
 * @param orderId - the order whose payment is read
 * @param amount - the open refund's amount, as a decimal in the payment's currency
 * @throws {Error} when the order has no payment
 */
export const openRefundOn = async (orderId: string, amount: string): Promise<void> => {
    const payment = await paymentRepository.findByOrderId(orderId);
    if (!payment) throw new Error(`order ${orderId} has no payment`);
    await paymentModel
        .updateOne(
            { _id: payment._id },
            {
                $set: { amountRefunded: amount },
                $push: {
                    refunds: {
                        amount,
                        currency: payment.currency,
                        status: 'pending',
                        reason: 'goodwill',
                        idempotencyKey: `open-${new Types.ObjectId().toHexString()}`
                    }
                }
            }
        )
        .exec();
};

/**
 * Append one refund record to an order's payment and count its amount as back, past every guard of
 * the real doors and with no event.
 *
 * @param orderId - the order whose payment is read
 * @param amount - a decimal in the payment's currency, added to what was already refunded
 * @param record - what the record says of itself, beside amount, currency and reason
 */
const pushRefundOn = async (
    orderId: string,
    amount: string,
    record: Partial<RefundRecord>
): Promise<string> => {
    const payment = await paymentRepository.findByOrderId(orderId);
    if (!payment) throw new Error(`order ${orderId} has no payment`);
    const { currency } = payment;
    const _id = new Types.ObjectId();
    await paymentModel
        .updateOne(
            { _id: payment._id },
            {
                $set: {
                    amountRefunded: toDecimalString(
                        addMoney(
                            toMinorUnits(payment.amountRefunded, currency),
                            toMinorUnits(amount, currency)
                        ),
                        currency
                    )
                },
                $push: {
                    refunds: {
                        _id,
                        amount,
                        currency,
                        reason: 'goodwill',
                        idempotencyKey: `raw-${_id.toHexString()}`,
                        ...record
                    }
                }
            }
        )
        .exec();
    return String(_id);
};

/**
 * A settled refund whose `payment.refunded` event was not delivered yet, so no listener has seen it.
 *
 * @param orderId - the order whose payment is read
 * @param amount - a decimal in the payment's currency
 * @param goods - the units the refund pays back, when it names any
 * @returns the refund record's id
 * @throws {Error} when the order has no payment
 */
export const settledRefundOn = (
    orderId: string,
    amount: string,
    goods?: RefundRecord['lines']
): Promise<string> =>
    pushRefundOn(orderId, amount, {
        status: 'succeeded',
        settledAt: new Date(),
        ...(goods ? { lines: goods, shipping: '0.00' } : {})
    });

/**
 * A refund the bank sent back after it had settled: `failed`, no `settledAt`, its amount still
 * counted as back.
 *
 * @param orderId - the order whose payment is read
 * @param amount - a decimal in the payment's currency
 * @returns the refund record's id
 * @throws {Error} when the order has no payment
 */
export const bouncedRefundOn = (orderId: string, amount: string): Promise<string> =>
    pushRefundOn(orderId, amount, {
        status: 'failed',
        failureReason: 'declined',
        reversedAt: new Date(),
        reversedAfterSettling: true
    });

/**
 * Record a chargeback the bank kept `amount` of, as a provider's report of a lost dispute leaves
 * it. Written straight to the row.
 *
 * @param orderId - the order whose payment was disputed
 * @param amount - what the bank kept, as a decimal in the payment's currency
 * @throws {Error} when the order has no payment
 */
export const loseChargeback = async (orderId: string, amount: string): Promise<void> => {
    const payment = await paymentRepository.findByOrderId(orderId);
    if (!payment) throw new Error(`order ${orderId} has no payment`);
    const now = new Date();
    await paymentModel
        .updateOne(
            { _id: payment._id },
            {
                $push: {
                    disputes: {
                        disputeRef: `dp_${new Types.ObjectId().toHexString()}`,
                        kind: 'chargeback',
                        status: 'lost',
                        reason: 'fraudulent',
                        amount,
                        currency: payment.currency,
                        fundsWithdrawn: true,
                        openedAt: now,
                        closedAt: now,
                        observedAt: now
                    }
                }
            }
        )
        .exec();
};

/**
 * The provider's own id for an order's payment intent, which the wire never publishes: what a test
 * needs to steer the fake provider's behaviour for that order.
 *
 * @throws {Error} when the order has no payment with an intent
 */
export const providerRefOf = (orderId: string): Promise<string> =>
    paymentRepository.findByOrderId(orderId).then((payment) => {
        if (!payment?.providerRef) throw new Error('the order has no provider intent');
        return payment.providerRef;
    });

/**
 * An order's refund records as stored, with the staff-only deadline stamp the wire never carries.
 *
 * @returns each record's `reason`, `returnId`, `dueBy` and `dueRule`; empty when it has no payment
 */
export const storedRefundStamps = (orderId: string) =>
    paymentRepository.findByOrderId(orderId).then((payment) =>
        (payment?.refunds ?? []).map(({ reason, returnId, dueBy, dueRule }) => ({
            reason,
            returnId,
            dueBy,
            dueRule
        }))
    );
