/**
 * @module
 * `returnService.unitsBackOf` — which units of an order came back, or were canceled before they
 * shipped. What `invoicing` compares its credit notes with.
 */

import { Types } from 'mongoose';
import { setupTestDb } from '@tests/setup-test-db';
import { returnService } from '../../services';
import { insertSettledReturn } from '../factories';

setupTestDb();

/** One product of the orders. */
const lamp = new Types.ObjectId().toString();

/** The other one. */
const book = new Types.ObjectId().toString();

/** A fresh order id per case: the returns are all a case needs of an order. */
const anOrder = () => new Types.ObjectId().toString();

/** One unit of `productId`. */
const one = (productId: string) => [{ productId, quantity: 1 }];

describe('returnService.unitsBackOf', () => {
    it('is empty for an order with no return', async () => {
        await expect(returnService.unitsBackOf(anOrder())).resolves.toEqual(new Map());
    });

    it('adds a received unit to a canceled one, per product', async () => {
        const orderId = anOrder();
        await insertSettledReturn({ orderId, lines: one(book) });
        await insertSettledReturn({
            orderId,
            lines: one(book),
            kind: 'cancellation',
            status: 'closed'
        });
        await insertSettledReturn({ orderId, lines: one(lamp), status: 'closed' });

        await expect(returnService.unitsBackOf(orderId)).resolves.toEqual(
            new Map([
                [book, 2],
                [lamp, 1]
            ])
        );
    });

    it('counts nothing for a replacement, a repair, a request or a refusal', async () => {
        const orderId = anOrder();
        await insertSettledReturn({ orderId, lines: one(book), remedy: 'replace' });
        await insertSettledReturn({
            orderId,
            lines: one(book),
            status: 'closed',
            remedy: 'repair'
        });
        await insertSettledReturn({ orderId, lines: one(book), status: 'requested' });
        await insertSettledReturn({ orderId, lines: one(book), status: 'declined' });

        await expect(returnService.unitsBackOf(orderId)).resolves.toEqual(new Map());
    });

    it('counts a return whose refund the proof of sending opened, before the goods arrive', async () => {
        const orderId = anOrder();
        await insertSettledReturn({
            orderId,
            lines: one(lamp),
            status: 'approved',
            proofOfSendingAt: new Date()
        });

        await expect(returnService.unitsBackOf(orderId)).resolves.toEqual(new Map([[lamp, 1]]));
    });

    it('does not count another order', async () => {
        await insertSettledReturn({ orderId: anOrder(), lines: one(book) });

        await expect(returnService.unitsBackOf(anOrder())).resolves.toEqual(new Map());
    });
});
