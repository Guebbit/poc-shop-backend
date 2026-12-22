/**
 * @module
 * What a settled payment says about when and where the money came from: the day it arrived (the
 * invoice's date and the day VAT is rated on) and the country of the card, when the provider said.
 * The read `invoicing` issues its documents from.
 */

import { paymentRepository } from '../repository';

/** The money date of a payment and the country of its card. */
export interface SettledReceipt {
    /** When the money arrived: a card's capture time, or the day staff typed. */
    receivedAt: Date;
    /** The country the card was issued in, when the provider reported it. */
    cardCountry?: string;
}

/**
 * The receipt of an order's payment.
 * @param orderId - the order whose payment is read
 * @returns what the payment recorded, or `undefined` when nothing was received (or settled before the money date was recorded)
 */
export const settledReceiptOf = (orderId: string): Promise<SettledReceipt | undefined> =>
    paymentRepository.findByOrderId(orderId).then((payment) =>
        payment?.receivedAt
            ? {
                  receivedAt: payment.receivedAt,
                  ...(payment.cardCountry ? { cardCountry: payment.cardCountry } : {})
              }
            : undefined
    );
