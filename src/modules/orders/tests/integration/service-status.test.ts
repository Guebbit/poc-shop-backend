/**
 * @module
 * `orders/services/status.ts` — the status moves other modules REPORT, never request. Real Mongo
 * throughout: the guarantee is the conditional write (`updateStatusIfIn`'s own `$in` filter), and a
 * mock cannot race against itself.
 */

import { setupTestDb } from '@tests/setup-test-db';
import {
    createOrder,
    seedOrder,
    seedDigitalOrder,
    readOrder,
    toOrderItem
} from '@modules/orders/tests/factories';
import { orderRepository } from '../../repository';
import { createUser } from '@modules/users/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import {
    addRate,
    allowCategories,
    seedStartingRates,
    seedStartingRules,
    startingRate,
    startingReason
} from '@modules/tax-rules/tests/factories';
import { withEnvironmentOverrides } from '@tests/environment';
import {
    markPaid,
    markProcessing,
    markShipped,
    markDelivered,
    markFulfillmentComplete
} from '../../services/status';
import { orderService } from '../../services';
import { NO_FULFILLMENT, type FulfillmentSummary } from '../../domain';
import { ORDER_STATUS_CHANGED } from '../../events';
import { markDomainEventsWired, onDomainEvent, resetDomainEvents } from '@kernel/events';
import { nudgeOutbox, outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import { shopDayOf } from '@modules/shop';
import { OrderStatus } from '@types';
import type { ClientSession } from 'mongoose';
import { withTransaction } from '@infrastructure/runtime/database';

setupTestDb();

// The outbox relay only delivers in a process whose modules are subscribed.
beforeEach(() => markDomainEventsWired());

afterEach(() => resetDomainEvents());

describe('markPaid', () => {
    it('moves a pending order to paid and announces it once', async () => {
        const order = await seedOrder(OrderStatus.pending);
        const events: unknown[] = [];
        onDomainEvent(ORDER_STATUS_CHANGED, (payload) => events.push(payload));

        const updated = await markPaid(String(order._id), undefined, new Date());

        expect(updated?.status).toBe(OrderStatus.paid);
        /**
         * Stamped in the SAME write as the status move — `services/scope.ts`'s `invoice` action
         * flag and `services/remove.ts`'s hard-delete refusal both read this.
         */
        expect(updated?.paidAt).toBeInstanceOf(Date);
        await expect(readOrder(String(order._id))).resolves.toHaveProperty('status', 'paid');
        await settleOutboxNudges();
        expect(events).toEqual([
            { orderId: String(order._id), from: OrderStatus.pending, to: OrderStatus.paid }
        ]);
    });

    it.each([OrderStatus.paid, OrderStatus.processing, OrderStatus.canceled])(
        'refuses and announces nothing from %s',
        async (status) => {
            const order = await seedOrder(status);
            const events: unknown[] = [];
            onDomainEvent(ORDER_STATUS_CHANGED, (payload) => events.push(payload));

            const updated = await markPaid(String(order._id), undefined, new Date());

            expect(updated).toBeNull();
            await settleOutboxNudges();
            expect(events).toEqual([]);
        }
    );
});

describe('markProcessing', () => {
    it('moves a paid order to processing and announces it once', async () => {
        const order = await seedOrder(OrderStatus.paid);
        const events: unknown[] = [];
        onDomainEvent(ORDER_STATUS_CHANGED, (payload) => events.push(payload));

        const updated = await markProcessing(String(order._id));

        expect(updated?.status).toBe(OrderStatus.processing);
        await settleOutboxNudges();
        expect(events).toEqual([
            { orderId: String(order._id), from: OrderStatus.paid, to: OrderStatus.processing }
        ]);
    });

    it('refuses from pending — an order must be paid first', async () => {
        const order = await seedOrder(OrderStatus.pending);

        const updated = await markProcessing(String(order._id));

        expect(updated).toBeNull();
    });

    it('is reachable on the service object, like its siblings', async () => {
        const order = await seedOrder(OrderStatus.paid);

        const updated = await orderService.markProcessing(String(order._id));

        expect(updated?.status).toBe(OrderStatus.processing);
    });
});

describe('markShipped', () => {
    it('moves a processing order to shipped and announces it once', async () => {
        const order = await seedOrder(OrderStatus.processing);
        const events: unknown[] = [];
        onDomainEvent(ORDER_STATUS_CHANGED, (payload) => events.push(payload));

        const updated = await markShipped(String(order._id));

        expect(updated?.status).toBe(OrderStatus.shipped);
        await settleOutboxNudges();
        expect(events).toEqual([
            { orderId: String(order._id), from: OrderStatus.processing, to: OrderStatus.shipped }
        ]);
    });

    it('refuses from paid — an order must be processing first', async () => {
        const order = await seedOrder(OrderStatus.paid);

        const updated = await markShipped(String(order._id));

        expect(updated).toBeNull();
    });
});

describe('markDelivered', () => {
    it('moves a shipped order to delivered and announces it once', async () => {
        const order = await seedOrder(OrderStatus.shipped);
        const events: unknown[] = [];
        onDomainEvent(ORDER_STATUS_CHANGED, (payload) => events.push(payload));

        const updated = await markDelivered(String(order._id), new Date());

        expect(updated?.status).toBe(OrderStatus.delivered);
        await settleOutboxNudges();
        expect(events).toEqual([
            { orderId: String(order._id), from: OrderStatus.shipped, to: OrderStatus.delivered }
        ]);
    });

    it('refuses from processing — a parcel must be shipped first', async () => {
        const order = await seedOrder(OrderStatus.processing);

        const updated = await markDelivered(String(order._id), new Date());

        expect(updated).toBeNull();
    });

    it('freezes the withdrawal deadline at the end of the 30th day after the delivery it was told about', async () => {
        const order = await seedOrder(OrderStatus.shipped);

        const updated = await markDelivered(String(order._id), new Date('2026-03-01T10:00:00Z'));

        expect(updated?.withdrawUntil?.toISOString()).toBe('2026-03-31T23:59:59.999Z');
    });

    it('freezes the two-year guarantee deadline beside it', async () => {
        const order = await seedOrder(OrderStatus.shipped);

        const updated = await markDelivered(String(order._id), new Date('2026-03-01T10:00:00Z'));

        expect(updated?.conformityUntil?.toISOString()).toBe('2028-03-08T23:59:59.999Z');
    });

    it('honours the shortest period a deployment may offer', () =>
        withEnvironmentOverrides({ NODE_WITHDRAWAL_PERIOD_DAYS: '21' }, async () => {
            const order = await seedOrder(OrderStatus.shipped);

            const updated = await markDelivered(
                String(order._id),
                new Date('2026-03-01T10:00:00Z')
            );

            expect(updated?.withdrawUntil?.toISOString()).toBe('2026-03-22T23:59:59.999Z');
        }));
});

/** Run one status door inside a transaction of its own, as `delivery`'s acts do. */
const inTransaction = <T>(door: (session: ClientSession) => Promise<T>): Promise<T> =>
    withTransaction(door);

describe('markFulfillmentComplete', () => {
    it('moves a physical order through shipped to delivered in one write, announcing both moves', async () => {
        const order = await seedOrder(OrderStatus.processing);
        const events: unknown[] = [];
        onDomainEvent(ORDER_STATUS_CHANGED, (payload) => events.push(payload));
        const at = new Date('2026-04-10T15:00:00Z');

        const updated = await inTransaction((session) =>
            markFulfillmentComplete(String(order._id), at, session)
        );
        // The caller of the session variant wakes the relay after its own commit.
        nudgeOutbox();
        await settleOutboxNudges();

        expect(updated?.status).toBe(OrderStatus.delivered);
        // The order only became complete at `at`: the clock counts from there.
        expect(updated?.withdrawUntil?.toISOString()).toBe('2026-05-10T23:59:59.999Z');
        expect(events).toEqual([
            { orderId: String(order._id), from: OrderStatus.processing, to: OrderStatus.shipped },
            { orderId: String(order._id), from: OrderStatus.shipped, to: OrderStatus.delivered }
        ]);
    });

    it('moves a digital-only order straight to delivered, announcing the one move, clock from payment', async () => {
        const order = await seedDigitalOrder(
            OrderStatus.processing,
            new Date('2026-03-01T10:00:00Z')
        );
        const events: unknown[] = [];
        onDomainEvent(ORDER_STATUS_CHANGED, (payload) => events.push(payload));

        const updated = await inTransaction((session) =>
            markFulfillmentComplete(String(order._id), new Date(), session)
        );
        nudgeOutbox();
        await settleOutboxNudges();

        expect(updated?.status).toBe(OrderStatus.delivered);
        expect(updated?.withdrawUntil?.toISOString()).toBe('2026-03-31T23:59:59.999Z');
        expect(events).toEqual([
            { orderId: String(order._id), from: OrderStatus.processing, to: OrderStatus.delivered }
        ]);
    });

    it.each([OrderStatus.paid, OrderStatus.shipped, OrderStatus.delivered])(
        'refuses an order that is %s, and announces nothing',
        async (status) => {
            const order = await seedOrder(status);

            const updated = await inTransaction((session) =>
                markFulfillmentComplete(String(order._id), new Date(), session)
            );

            expect(updated).toBeNull();
            expect(await outboxEventModel.countDocuments()).toBe(0);
        }
    );

    it('leaves the order where it was when the caller’s transaction rolls back', async () => {
        const order = await seedOrder(OrderStatus.processing);

        await expect(
            inTransaction((session) =>
                markFulfillmentComplete(String(order._id), new Date(), session).then(() => {
                    throw new Error('a later write of the act failed');
                })
            )
        ).rejects.toThrow('a later write of the act failed');

        expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(
            OrderStatus.processing
        );
        expect(await outboxEventModel.countDocuments()).toBe(0);
    });
});

describe('the doors that take the caller’s session', () => {
    it('markShipped commits and announces with the caller’s transaction, and not before it', async () => {
        const order = await seedOrder(OrderStatus.processing);

        const updated = await inTransaction((session) =>
            markShipped(String(order._id), session).then(async (moved) => {
                // Inside the transaction nothing is visible to anyone else yet.
                expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(
                    OrderStatus.processing
                );
                return moved;
            })
        );

        expect(updated?.status).toBe(OrderStatus.shipped);
        expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(
            OrderStatus.shipped
        );
        expect(await outboxEventModel.countDocuments({ name: ORDER_STATUS_CHANGED })).toBe(1);
    });

    it('markDelivered freezes the deadline from the arrival it is handed', async () => {
        const order = await seedOrder(OrderStatus.shipped);

        const updated = await inTransaction((session) =>
            markDelivered(String(order._id), new Date('2026-06-01T08:00:00Z'), session)
        );

        expect(updated?.withdrawUntil?.toISOString()).toBe('2026-07-01T23:59:59.999Z');
    });
});

describe('two callers racing the same move', () => {
    it('lands the write, and fires the event, exactly once', async () => {
        const order = await seedOrder(OrderStatus.pending);
        const events: unknown[] = [];
        onDomainEvent(ORDER_STATUS_CHANGED, (payload) => events.push(payload));

        const [first, second] = await Promise.all([
            markPaid(String(order._id), undefined, new Date()),
            markPaid(String(order._id), undefined, new Date())
        ]);

        // Exactly one of the two racing calls sees the document it moved.
        expect([first, second].filter(Boolean)).toHaveLength(1);
        await settleOutboxNudges();
        expect(events).toHaveLength(1);
    });
});

/**
 * Write the summary the way `delivery` does, then ask `orders` to settle, in one transaction: the
 * order reads its own stored summary, as it does inside a real act.
 */
const settleAfterSummary = (
    orderId: string,
    fields: Partial<FulfillmentSummary>,
    at: Date,
    session: ClientSession
) =>
    orderService
        .recordFulfillmentProgress(orderId, { ...NO_FULFILLMENT, ...fields }, session)
        .then(() => orderService.settleFulfillment(orderId, at, session, 'admin-1'));

describe('settleFulfillment', () => {
    it('ships a processing order once the last unit left and a shipment is out', async () => {
        const order = await seedOrder(OrderStatus.processing);

        const settled = await inTransaction((session) =>
            settleAfterSummary(
                String(order._id),
                { shipped: true, undelivered: 1 },
                new Date(),
                session
            )
        );

        expect(settled).toEqual({ reportCanceled: undefined });
        expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(
            OrderStatus.shipped
        );
    });

    it('delivers a shipped order once every shipment arrived, the clock from the arrival', async () => {
        const order = await seedOrder(OrderStatus.shipped);

        await inTransaction((session) =>
            settleAfterSummary(
                String(order._id),
                { shipped: true, lastDeliveredAt: new Date('2026-06-01T08:00:00Z') },
                new Date('2026-06-01T08:00:00Z'),
                session
            )
        );

        const stored = await readOrder(String(order._id));
        expect(stored?.status).toBe(OrderStatus.delivered);
        expect(stored?.withdrawUntil?.toISOString()).toBe('2026-07-01T23:59:59.999Z');
    });

    it('completes a processing order in one act when everything arrived', async () => {
        const order = await seedOrder(OrderStatus.processing);

        await inTransaction((session) =>
            settleAfterSummary(
                String(order._id),
                { shipped: true, lastDeliveredAt: new Date() },
                new Date(),
                session
            )
        );

        expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(
            OrderStatus.delivered
        );
    });

    it('cancels with cause lost when nothing ever arrived, handing back the report callback', async () => {
        const order = await seedOrder(OrderStatus.processing);

        const settled = await inTransaction((session) =>
            settleAfterSummary(String(order._id), { shipped: true }, new Date(), session)
        );

        expect(settled?.reportCanceled).toEqual(expect.any(Function));
        expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(
            OrderStatus.canceled
        );
    });

    it('moves nothing while units remain', async () => {
        const order = await seedOrder(OrderStatus.processing);

        const settled = await inTransaction((session) =>
            settleAfterSummary(
                String(order._id),
                { shipped: true, remaining: 2, undelivered: 1 },
                new Date(),
                session
            )
        );

        expect(settled).toEqual({ reportCanceled: undefined });
        expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(
            OrderStatus.processing
        );
        expect(await outboxEventModel.countDocuments()).toBe(0);
    });

    it('leaves an order an override already moved to shipped alone when a delivery lands, units remaining', async () => {
        const order = await seedOrder(OrderStatus.shipped);

        const settled = await inTransaction((session) =>
            settleAfterSummary(
                String(order._id),
                { shipped: true, remaining: 3, lastDeliveredAt: new Date() },
                new Date(),
                session
            )
        );

        expect(settled).toEqual({ reportCanceled: undefined });
        expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(
            OrderStatus.shipped
        );
        expect(await outboxEventModel.countDocuments()).toBe(0);
    });

    it('answers null for an order that does not exist', async () => {
        const settled = await inTransaction((session) =>
            orderService.settleFulfillment('64b7f0f0f0f0f0f0f0f0f0f0', new Date(), session)
        );

        expect(settled).toBeNull();
    });
});

describe('reopenForFulfillment', () => {
    it.each([OrderStatus.shipped, OrderStatus.delivered])(
        'steps a %s order back to processing, announcing the move',
        async (status) => {
            const order = await seedOrder(status);

            const reopened = await inTransaction((session) =>
                orderService.reopenForFulfillment(String(order._id), session, 'admin-1')
            );

            expect(reopened).toBe(true);
            expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(
                OrderStatus.processing
            );
            expect(await outboxEventModel.countDocuments({ name: ORDER_STATUS_CHANGED })).toBe(1);
        }
    );

    it('is a no-op on an order that is already processing', async () => {
        const order = await seedOrder(OrderStatus.processing);

        const reopened = await inTransaction((session) =>
            orderService.reopenForFulfillment(String(order._id), session)
        );

        expect(reopened).toBe(true);
        expect(await outboxEventModel.countDocuments()).toBe(0);
    });

    it.each([OrderStatus.pending, OrderStatus.paid, OrderStatus.canceled])(
        'answers null for a %s order and writes nothing',
        async (status) => {
            const order = await seedOrder(status);

            const reopened = await inTransaction((session) =>
                orderService.reopenForFulfillment(String(order._id), session)
            );

            expect(reopened).toBeNull();
            expect(await readOrder(String(order._id)).then((one) => one?.status)).toBe(status);
            expect(await outboxEventModel.countDocuments()).toBe(0);
        }
    );
});

/**
 * An unpaid order of one line, with its class and what it froze at checkout overridden.
 * @param frozen - what the line froze: its class, rate, category and reason
 */
const pendingWith = async (frozen: Record<string, unknown>) => {
    const user = await createUser();
    const product = await createProduct({ price: '100.00' });
    const line = toOrderItem(product, 1);
    const order = await createOrder(user, [{ ...line, product: { ...line.product, ...frozen } }]);
    return String(order._id);
};

/** The one line of a stored order. */
const lineOf = (orderId: string) =>
    orderRepository.findById(orderId).then((order) => order?.items[0].product);

describe('markPaid — the tax point', () => {
    beforeEach(seedStartingRates);
    beforeEach(seedStartingRules);

    it('re-rates a line to its class’s rate on the payment day, and the gross stays', async () => {
        const orderId = await pendingWith({ taxClass: 'reduced', taxRate: 0.04, vatCategory: 'S' });

        await markPaid(orderId, undefined, new Date());

        expect(await lineOf(orderId)).toMatchObject({
            taxRate: startingRate('reduced'),
            vatCategory: 'S',
            price: '100.00'
        });
    });

    it('pays an exempt line whose class now has a rate as a taxed one, its reason cleared', async () => {
        const orderId = await pendingWith({
            taxClass: 'second_reduced',
            taxRate: 0,
            vatCategory: 'E',
            vatExemptionReason: 'art_10',
            naturaCode: 'N4',
            vatexCode: 'VATEX-EU-132',
            exemptionText: 'old words',
            legalReference: 'old'
        });

        await markPaid(orderId, undefined, new Date());

        const line = await lineOf(orderId);
        expect(line).toMatchObject({ taxRate: startingRate('second_reduced'), vatCategory: 'S' });
        expect(line?.vatExemptionReason).toBeUndefined();
        expect(line?.naturaCode).toBeUndefined();
        expect(line?.exemptionText).toBeUndefined();
        expect(line?.legalReference).toBeUndefined();
        expect(line?.vatexCode).toBeUndefined();
    });

    it('keeps the category of a line still at 0 %, and re-reads its reason’s wording by key', async () => {
        const orderId = await pendingWith({
            taxClass: 'zero',
            taxRate: 0,
            vatCategory: 'E',
            vatExemptionReason: 'art_10',
            exemptionText: 'old words'
        });

        await markPaid(orderId, undefined, new Date());

        const line = await lineOf(orderId);
        expect(line).toMatchObject({ vatCategory: 'E', vatExemptionReason: 'art_10' });
        expect(line?.exemptionText).toBe(startingReason('art_10')?.text);
    });

    it('changes nothing for a line whose category the country no longer allows: the allowed list is not read', async () => {
        await allowCategories(['S']);
        const orderId = await pendingWith({
            taxClass: 'zero',
            taxRate: 0,
            vatCategory: 'E',
            vatExemptionReason: 'art_10'
        });

        await markPaid(orderId, undefined, new Date());

        expect(await lineOf(orderId)).toMatchObject({
            vatCategory: 'E',
            vatExemptionReason: 'art_10'
        });
        expect(
            await outboxEventModel.countDocuments({ name: 'order.line_category_unresolved' })
        ).toBe(0);
    });

    it('keeps a taxed line taxed when its class went to 0 %, pays the order, and tells staff', async () => {
        await addRate({ taxClass: 'second_reduced', rate: 0 });
        const orderId = await pendingWith({
            taxClass: 'second_reduced',
            taxRate: 0.05,
            vatCategory: 'S'
        });

        const paid = await markPaid(orderId, undefined, new Date());

        expect(paid?.status).toBe(OrderStatus.paid);
        expect(await lineOf(orderId)).toMatchObject({ taxRate: 0.05, vatCategory: 'S' });
        const rows = await outboxEventModel.find({ name: 'order.line_category_unresolved' }).lean();
        expect(rows).toHaveLength(1);
        expect(rows[0].payload).toMatchObject({
            orderId,
            paidOn: shopDayOf(new Date()),
            lines: [
                expect.objectContaining({
                    taxClass: 'second_reduced',
                    zeroSince: shopDayOf(new Date())
                })
            ]
        });
    });

    it('writes no unresolved event for a line that re-rated cleanly', async () => {
        const orderId = await pendingWith({ taxClass: 'reduced', taxRate: 0.04, vatCategory: 'S' });

        await markPaid(orderId, undefined, new Date());

        expect(
            await outboxEventModel.countDocuments({ name: 'order.line_category_unresolved' })
        ).toBe(0);
    });
});
