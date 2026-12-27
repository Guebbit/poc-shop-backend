/**
 * @module
 * How much money is back on one payment, the questions `invoicing` asks: whether it stands refunded
 * past what it took (a credit-note to-do sends staff to the payment then), and whether the whole of
 * it is back or a bank kept some (what staff may reverse).
 */

import { toMinorUnits } from '@domain-primitives/money';
import { anyDisputeKeptMoney } from '../domain';
import { paymentRepository } from '../repository';

/**
 * @param paymentId - the payment asked about
 * @returns whether it is on the payments page's over-refunded list
 */
export const isOverRefunded = (paymentId: string): Promise<boolean> =>
    paymentRepository.isOverRefunded(paymentId);

/**
 * What `amountRefunded` says of an order's payment: it counts a refund from the moment it is opened,
 * and one the bank sent back stays in it.
 *
 * @param orderId - whose payment is read
 * @returns `whole` once everything paid is back, `bankKept` once a lost dispute left money with the
 *   bank; both `false` with no payment
 */
export const moneyBackOn = (orderId: string): Promise<{ whole: boolean; bankKept: boolean }> =>
    paymentRepository.findByOrderId(orderId).then((payment) =>
        payment
            ? {
                  whole:
                      toMinorUnits(payment.amountRefunded, payment.currency) >=
                      toMinorUnits(payment.amount, payment.currency),
                  bankKept: anyDisputeKeptMoney(payment)
              }
            : { whole: false, bankKept: false }
    );
