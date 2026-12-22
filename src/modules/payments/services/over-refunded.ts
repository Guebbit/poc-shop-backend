/**
 * @module
 * Whether one payment stands refunded past what it took: the question a credit-note to-do asks so
 * its text can send staff to the payment too.
 */

import { paymentRepository } from '../repository';

/**
 * @param paymentId - the payment asked about
 * @returns whether it is on the payments page's over-refunded list
 */
export const isOverRefunded = (paymentId: string): Promise<boolean> =>
    paymentRepository.isOverRefunded(paymentId);
