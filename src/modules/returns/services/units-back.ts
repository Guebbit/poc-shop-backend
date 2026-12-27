/**
 * @module
 * Which units of an order came back, or were cancelled before shipping: what `invoicing` compares
 * its credit notes with.
 *
 * @see docs/modules/returns.md#reads-for-the-stats
 */

import { accountsOf, quantitiesByProduct } from '../domain';
import { returnRepository } from '../repository';

/**
 * The units of an order that are back, counted the way a later cancel or return counts them.
 *
 * @param orderId - whose returns and cancellations are counted
 * @returns product id → units; empty when the order has no return
 */
export const unitsBackOf = (orderId: string): Promise<Map<string, number>> =>
    returnRepository.findByOrderId(orderId).then((returns) => {
        // Every return of an order is in the order's currency: the first one names it.
        const [first] = returns;
        return quantitiesByProduct(
            returns.length === 0 ? [] : accountsOf(returns, first.currency).accountedFor
        );
    });
