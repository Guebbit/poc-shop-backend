/**
 * @module
 * A withdrawal before dispatch with real money behind it: the order is canceled, the payment goes
 * back in full through the order's own refund path, and the return written beside it is closed at
 * birth. Pins what crosses module lines — one `payment.refunded`, one credit note, one mail from
 * `returns` — so a refund and a return never announce the same money twice.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { createUser } from '@modules/users/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import {
    createOrder,
    forceOrderStatus,
    readOrder,
    toOrderItem
} from '@modules/orders/tests/factories';
import { onDomainEvent, resetDomainEvents } from '@kernel/events';
import { outboxEventModel, settleOutboxNudges } from '@kernel/outbox';
import { enqueueEmail } from '@infrastructure/adapters/mailer';
import { translator } from '@infrastructure/i18n';
import { OrderStatus } from '@types';
import { inventoryService } from '@modules/inventory';
import { invoicingService } from '@modules/invoicing';
import { paymentService, PAYMENT_REFUNDED } from '@modules/payments';
import paymentsModule from '@modules/payments/module';
import invoicingModule from '@modules/invoicing/module';
import returnsModule from '../../module';
import { registerCheckoutModules } from '@tests/checkout-modules';
import {
    asAdmin,
    asCustomer,
    asModerator,
    callerContextAs,
    testCallerContext
} from '@tests/callers';
import { returnService } from '../../services';
import { returnRepository } from '../../repository';
import { eventually } from '@tests/eventually';
import {
    loseChargeback,
    openRefundOn,
    payByCard,
    refundOrderPayment,
    storedRefundStamps
} from '@modules/payments/tests/factories';
import { fulfillmentOrdersOf, setFirstLineShipped } from '@modules/delivery/tests/factories';
import { deliveryService } from '@modules/delivery';
import { withdrawalRefundDueBy } from '@modules/orders';
import { shopTimezone } from '@modules/shop';
import { seedInvoicingSetting } from '@modules/invoicing/tests/factories';

jest.mock('@infrastructure/adapters/mailer', () => ({
    __esModule: true,
    enqueueEmail: jest.fn()
}));

/** Stands in for the mail queue; the cases assert which mail was enqueued. */
const mockEnqueueEmail = enqueueEmail as jest.MockedFunction<typeof enqueueEmail>;

setupTestDb();
beforeEach(seedInvoicingSetting);

beforeEach(() => {
    registerCheckoutModules([paymentsModule, invoicingModule, returnsModule]);
    mockEnqueueEmail.mockClear();
});

afterEach(() => resetDomainEvents());

/** A customer who bought a shirt (30.00) and a mug (10.00), and paid for it by card. */
const paidOrder = async () => {
    const user = await createUser({ email: 'withdrawer@example.com' });
    const shirt = await createProduct({ title: 'Shirt', price: '30.00', onHand: 10 });
    const mug = await createProduct({ title: 'Mug', price: '10.00', onHand: 10 });
    const order = await createOrder(user, [toOrderItem(shirt, 1), toOrderItem(mug, 1)]);
    const orderId = String(order._id);
    await inventoryService.reserveForOrder(orderId, [
        { productId: String(shirt._id), quantity: 1 },
        { productId: String(mug._id), quantity: 1 }
    ]);
    await payByCard(order, user);
    // Delivery is after the response: let the relay publish the settlement's rows first.
    await settleOutboxNudges();
    return { user, orderId };
};

describe('a withdrawal before dispatch on a paid order', () => {
    it('refunds the payment once, issues its credit note, and writes the return closed', async () => {
        const { user, orderId } = await paidOrder();
        const refunds: { returnId?: string; amount: string; full: boolean }[] = [];
        onDomainEvent(PAYMENT_REFUNDED, (payload) => void refunds.push(payload));

        const outcome = await returnService.createReturn(
            { orderId, reason: 'withdrawal' },
            asCustomer(user.id),
            testCallerContext
        );

        expect(outcome.success).toBe(true);
        const stored = await readOrder(orderId);
        expect(stored?.status).toBe(OrderStatus.canceled);
        // The refund is the cancel's event, delivered by the relay after the response.
        await settleOutboxNudges();
        const payment = await paymentService.getForOrder(orderId, asAdmin());
        expect(payment.success && payment.data).toMatchObject({
            status: 'succeeded',
            displayStatus: 'refunded',
            amountRefunded: '40.00'
        });
        const [written] = await returnRepository.findByOrderId(orderId);
        expect(written).toMatchObject({ status: 'closed', refundAmount: '40.00', lines: [] });

        // Both listeners of the one event run inside the relay pass; the drain waits for both.
        await settleOutboxNudges();
        /**
         * The refund is the order's own, not the return's: it carries no `returnId`, and the
         * return — closed already — is not closed a second time by it.
         */
        expect(refunds).toEqual([expect.objectContaining({ amount: '40.00', full: true })]);
        expect(refunds[0].returnId).toBeUndefined();
        const notes = await invoicingService.findCreditNotesForOrder(orderId);
        expect(notes).toHaveLength(1);
    });

    it('stamps the refund with the end of the shop day 14 days after the shop was told', async () => {
        const { user, orderId } = await paidOrder();

        const outcome = await returnService.createReturn(
            { orderId, reason: 'withdrawal' },
            asCustomer(user.id),
            testCallerContext
        );
        await settleOutboxNudges();

        const [written] = await returnRepository.findByOrderId(orderId);
        expect(outcome.success).toBe(true);
        expect(await storedRefundStamps(orderId)).toEqual([
            expect.objectContaining({
                dueRule: 'withdrawal',
                dueBy: withdrawalRefundDueBy(written.requestedAt, shopTimezone())
            })
        ]);
    });

    it('sends one mail from returns — the acknowledgement, never the return-closed notice', async () => {
        const { user, orderId } = await paidOrder();
        mockEnqueueEmail.mockClear();

        await returnService.createReturn(
            { orderId, reason: 'withdrawal' },
            asCustomer(user.id),
            testCallerContext
        );
        await settleOutboxNudges();

        const notices = mockEnqueueEmail.mock.calls.filter(
            ([, template]) => template === 'returns.notice'
        );
        expect(notices).toHaveLength(1);
        expect(notices[0][0].subject).toBe('We received your withdrawal');
        // No goods are expected, so no postage line and no address to send them to.
        expect(notices[0][2]).toMatchObject({ postage: undefined, address: undefined });
    });

    it('tells the buyer the money is back exactly once, and never mails a cancel notice', async () => {
        const { user, orderId } = await paidOrder();
        mockEnqueueEmail.mockClear();

        await returnService.createReturn(
            { orderId, reason: 'withdrawal' },
            asCustomer(user.id),
            testCallerContext
        );

        const named = (template: string) =>
            mockEnqueueEmail.mock.calls.filter(([, name]) => name === template);
        await settleOutboxNudges();
        /**
         * The refund mail starts inside `announceRefund` with `void`, so `settleOutboxNudges`
         * returns before it is sent.
         */
        await eventually(() => named('payments.refund-issued').length > 0);

        expect(named('payments.refund-issued')).toHaveLength(1);
        expect(named('returns.notice')).toHaveLength(1);
        // A withdrawal is acknowledged by `returns`; the person-cancel mail is not for it.
        expect(named('orders.order-canceled')).toHaveLength(0);
    });
});

/** The withdrawal's own outbox rows for the order, whatever their delivery state. */
const withdrawalRows = (orderId: string) =>
    outboxEventModel.countDocuments({
        aggregateId: orderId,
        name: { $in: ['order.canceled', 'return.requested', 'return.closed'] }
    });

describe('a withdrawal before dispatch that dies half way', () => {
    it('keeps the order and writes nothing when the dated record cannot be written', async () => {
        const { user, orderId } = await paidOrder();
        jest.spyOn(returnRepository, 'create').mockRejectedValueOnce(new Error('disk full'));

        await expect(
            returnService.createReturn(
                { orderId, reason: 'withdrawal' },
                asCustomer(user.id),
                testCallerContext
            )
        ).rejects.toThrow('disk full');

        // Record and cancel both or neither: the cancel rolled back with the record.
        const stored = await readOrder(orderId);
        expect(stored?.status).toBe(OrderStatus.paid);
        expect(await returnRepository.findByOrderId(orderId)).toEqual([]);
        expect(await withdrawalRows(orderId)).toBe(0);
    });

    it('writes no record when the cancel cannot announce itself', async () => {
        const { user, orderId } = await paidOrder();
        jest.spyOn(outboxEventModel, 'create').mockRejectedValueOnce(new Error('disk full'));

        await expect(
            returnService.createReturn(
                { orderId, reason: 'withdrawal' },
                asCustomer(user.id),
                testCallerContext
            )
        ).rejects.toThrow('disk full');

        const stored = await readOrder(orderId);
        expect(stored?.status).toBe(OrderStatus.paid);
        expect(await returnRepository.findByOrderId(orderId)).toEqual([]);
        expect(await withdrawalRows(orderId)).toBe(0);
    });
});

/**
 * Two shirts (30.00 each) and a made-to-order mug (10.00), paid by card and `processing`: the
 * shirts' fulfillment order and the mug's, in that order.
 */
const processingWithMadeToOrder = async () => {
    const user = await createUser({ email: 'bespoke-withdrawer@example.com' });
    const shirt = await createProduct({ title: 'Shirt', price: '30.00', onHand: 10 });
    const mug = await createProduct({
        title: 'Mug',
        price: '10.00',
        onHand: 10,
        noWithdrawal: true
    });
    const order = await createOrder(user, [toOrderItem(shirt, 2), toOrderItem(mug, 1)]);
    const orderId = String(order._id);
    await inventoryService.reserveForOrder(orderId, [
        { productId: String(shirt._id), quantity: 2 },
        { productId: String(mug._id), quantity: 1 }
    ]);
    await payByCard(order, user);
    await settleOutboxNudges();
    await forceOrderStatus(orderId, OrderStatus.processing);
    const [shirts, mugs] = await fulfillmentOrdersOf(orderId);
    return { user, orderId, shirtsGroup: String(shirts._id), mugGroup: String(mugs._id) };
};

/**
 * A shirt (30.00, in stock), a made-to-order mug (10.00) and two preorder games (10.00 each, waiting
 * on the shelf), paid by card and `processing`: three live groups, two of them eligible for a
 * withdrawal (the shirts', the games'), the mug's not.
 */
const processingWithPreorderAndMadeToOrder = async () => {
    const user = await createUser({ email: 'preorder-withdrawer@example.com' });
    const shirt = await createProduct({ title: 'Shirt', price: '30.00', onHand: 10 });
    const mug = await createProduct({
        title: 'Mug',
        price: '10.00',
        onHand: 10,
        noWithdrawal: true
    });
    const game = await createProduct({
        title: 'Game',
        price: '10.00',
        onHand: 0,
        releaseDate: new Date(Date.now() + 30 * 86_400_000).toISOString()
    });
    const gameId = String(game._id);
    await inventoryService.setBackorderLimit(gameId, 5);
    const order = await createOrder(user, [
        toOrderItem(shirt, 1),
        toOrderItem(mug, 1),
        toOrderItem(game, 2)
    ]);
    const orderId = String(order._id);
    await inventoryService.reserveForOrder(orderId, [
        { productId: String(shirt._id), quantity: 1 },
        { productId: String(mug._id), quantity: 1 },
        { productId: gameId, quantity: 2, kind: 'backorder' }
    ]);
    await payByCard(order, user);
    await settleOutboxNudges();
    await forceOrderStatus(orderId, OrderStatus.processing);
    const groups = await fulfillmentOrdersOf(orderId);
    const groupOf = (productId: string) => {
        const found = groups.find(({ lines }) =>
            lines.some((line) => line.productId === productId)
        );
        if (!found) throw new Error('the order did not split');
        return String(found._id);
    };
    return {
        user,
        game,
        orderId,
        shirtsGroup: groupOf(String(shirt._id)),
        preorderGroup: groupOf(gameId)
    };
};

/** An order's status as stored. */
const statusOf = (orderId: string) => readOrder(orderId).then((order) => order?.status);

/** Staff cancel one group of an order, as a moderator does for a buyer. */
const staffCancelGroup = (orderId: string, fulfillmentOrderId: string) =>
    returnService.createReturn(
        { orderId, reason: 'other', kind: 'cancellation', fulfillmentOrderId },
        asModerator(),
        callerContextAs('moderator')
    );

/** The buyer withdraws from the whole order. */
const buyerWithdraws = (user: { id: string }, orderId: string) =>
    returnService.createReturn(
        { orderId, reason: 'withdrawal' },
        asCustomer(user.id),
        callerContextAs('customer', user.id)
    );

/** The `returns.notice` mails queued since the last clear, once the outbox has drained. */
const noticesSent = () =>
    settleOutboxNudges().then(() =>
        mockEnqueueEmail.mock.calls
            .filter(([, template]) => template === 'returns.notice')
            .map(([{ subject }, , data]) => ({ subject, data }))
    );

/** What one notice's two sentences about a partial withdrawal must hold. */
const naming = (canceled: string, kept?: string) => ({
    canceled: expect.stringContaining(canceled),
    kept: kept === undefined ? undefined : expect.stringContaining(kept)
});

/** The buyer cancels one group of their order alone, by withdrawing. */
const buyerCancelsGroup = (user: { id: string }, orderId: string, fulfillmentOrderId: string) =>
    returnService.createReturn(
        { orderId, reason: 'withdrawal', kind: 'cancellation', fulfillmentOrderId },
        asCustomer(user.id),
        callerContextAs('customer', user.id)
    );

describe('the acknowledgement of a withdrawal that cancels only some goods', () => {
    // A queued `Once` a failing case never consumed would answer the next one.
    afterEach(() => jest.restoreAllMocks());

    it('names what the buyer’s withdrawal cancelled and what stays', async () => {
        const { user, orderId } = await processingWithMadeToOrder();
        mockEnqueueEmail.mockClear();

        await buyerWithdraws(user, orderId);
        const notices = await noticesSent();

        expect(notices).toHaveLength(1);
        expect(notices[0].data).toMatchObject(naming('2 × Shirt', '1 × Mug'));
    });

    it('names the same two when staff record the withdrawal', async () => {
        const { orderId } = await processingWithMadeToOrder();
        mockEnqueueEmail.mockClear();

        await returnService.createReturn(
            { orderId, reason: 'withdrawal', requestedAt: new Date(), statedVia: 'phone' },
            asModerator(),
            callerContextAs('moderator')
        );
        const notices = await noticesSent();

        expect(notices).toHaveLength(1);
        expect(notices[0].subject).toBe('We recorded your withdrawal');
        expect(notices[0].data).toMatchObject(naming('2 × Shirt', '1 × Mug'));
    });

    it('names each cancelled group’s own goods, and only the made-to-order ones as staying', async () => {
        const { user, orderId } = await processingWithPreorderAndMadeToOrder();
        mockEnqueueEmail.mockClear();

        await buyerWithdraws(user, orderId);
        const notices = await noticesSent();

        expect(notices).toHaveLength(2);
        expect(notices.map(({ data }) => data)).toEqual(
            expect.arrayContaining([
                expect.objectContaining(naming('1 × Shirt', '1 × Mug')),
                expect.objectContaining(naming('2 × Game', '1 × Mug'))
            ])
        );
        for (const { data } of notices) expect(data?.kept).not.toMatch(/Shirt|Game/);
    });

    it('names the one group cancelled alone, and not the other goods that stay', async () => {
        const { user, orderId, preorderGroup } = await processingWithPreorderAndMadeToOrder();
        mockEnqueueEmail.mockClear();

        await buyerCancelsGroup(user, orderId, preorderGroup);
        const notices = await noticesSent();

        expect(notices).toHaveLength(1);
        expect(notices[0].data).toMatchObject(naming('2 × Game', '1 × Mug'));
        // The shirt stays too, so the sentence must not read as the whole list.
        expect(notices[0].data?.kept).toContain('still includes');
        expect(`${String(notices[0].data?.canceled)} ${String(notices[0].data?.kept)}`).not.toMatch(
            /Shirt/
        );
    });

    it('says nothing about what stays for one group cancelled while the order is only paid', async () => {
        const { user, orderId, shirtsGroup } = await processingWithMadeToOrder();
        await forceOrderStatus(orderId, OrderStatus.paid);
        mockEnqueueEmail.mockClear();

        await buyerCancelsGroup(user, orderId, shirtsGroup);
        const notices = await noticesSent();

        expect(notices).toHaveLength(1);
        expect(notices[0].data).toMatchObject(naming('2 × Shirt'));
    });

    it('adds neither sentence when the whole order goes', async () => {
        const { user, orderId } = await processingWithMadeToOrder();
        await forceOrderStatus(orderId, OrderStatus.paid);
        mockEnqueueEmail.mockClear();

        await buyerWithdraws(user, orderId);
        const notices = await noticesSent();

        expect(await statusOf(orderId)).toBe(OrderStatus.canceled);
        expect(notices).toHaveLength(1);
        expect(notices[0].data).toMatchObject({ canceled: undefined, kept: undefined });
    });

    it('adds neither sentence once something has shipped', async () => {
        const { user, orderId, shirtsGroup, preorderGroup } =
            await processingWithPreorderAndMadeToOrder();
        const shipped = await deliveryService.shipFulfillmentOrder(
            shirtsGroup,
            {},
            asAdmin(),
            callerContextAs('admin')
        );
        expect(shipped.success).toBe(true);
        await settleOutboxNudges();
        mockEnqueueEmail.mockClear();

        await buyerCancelsGroup(user, orderId, preorderGroup);
        const notices = await noticesSent();

        expect(notices).toHaveLength(1);
        expect(notices[0].data).toMatchObject({ canceled: undefined, kept: undefined });
    });

    it('still names what was cancelled when what stays cannot be read', async () => {
        const { user, orderId } = await processingWithMadeToOrder();
        const read = deliveryService.remainderOptions.bind(deliveryService);
        // The withdrawal reads the live groups, the group's cancel reads them again, the mail last.
        jest.spyOn(deliveryService, 'remainderOptions')
            .mockImplementationOnce(read)
            .mockImplementationOnce(read)
            .mockRejectedValueOnce(new Error('database gone'));
        mockEnqueueEmail.mockClear();

        await buyerWithdraws(user, orderId);
        const notices = await noticesSent();

        expect(notices).toHaveLength(1);
        expect(notices[0].data).toMatchObject(naming('2 × Shirt'));
    });
});

/** A 409 `RETURN_NOTHING_TO_CANCEL` saying this. */
const refusedSaying = (message: string) => ({
    success: false,
    status: 409,
    errors: [{ code: 'RETURN_NOTHING_TO_CANCEL', message }]
});

/** What the buyer read before this refusal had its own text, and staff and a remainder still do. */
const CANCEL_THE_ORDER_INSTEAD =
    'There is nothing left to cancel here. If nothing has shipped yet, cancel the whole order instead.';

describe('a second withdrawal once only made-to-order goods are left', () => {
    it('tells the buyer there is nothing more to cancel, and mails nothing', async () => {
        const { user, orderId } = await processingWithMadeToOrder();
        await buyerWithdraws(user, orderId);
        await settleOutboxNudges();
        mockEnqueueEmail.mockClear();

        const again = await buyerWithdraws(user, orderId);

        expect(again).toMatchObject(
            refusedSaying(
                'There is nothing more to cancel here. If you want to ask about what is left, write to us.'
            )
        );
        expect(await noticesSent()).toEqual([]);
    });

    it.each(['en', 'it'])('gives that text no reason in terms of a right, in %s', (locale) => {
        const message = translator(locale)('returns.nothing-more-to-cancel');

        expect(message).not.toBe('returns.nothing-more-to-cancel');
        expect(message).not.toMatch(/right|diritto/i);
    });

    it('keeps the old text for staff recording it, who may cancel the whole order', async () => {
        const { user, orderId } = await processingWithMadeToOrder();
        await buyerWithdraws(user, orderId);

        const recorded = await returnService.createReturn(
            { orderId, reason: 'withdrawal', requestedAt: new Date(), statedVia: 'phone' },
            asModerator(),
            callerContextAs('moderator')
        );

        expect(recorded).toMatchObject(refusedSaying(CANCEL_THE_ORDER_INSTEAD));
    });

    it('keeps the old text for a group that is already cancelled', async () => {
        const { user, orderId, shirtsGroup } = await processingWithMadeToOrder();
        await buyerWithdraws(user, orderId);

        const again = await buyerCancelsGroup(user, orderId, shirtsGroup);

        expect(again).toMatchObject(refusedSaying(CANCEL_THE_ORDER_INSTEAD));
    });
});

describe('a withdrawal once the shop has started on made-to-order goods', () => {
    it('cancels the whole order when staff already canceled the made-to-order group, and records what was left to refund', async () => {
        const { user, orderId, mugGroup } = await processingWithMadeToOrder();
        const staff = await staffCancelGroup(orderId, mugGroup);
        expect(staff.success).toBe(true);

        const outcome = await buyerWithdraws(user, orderId);

        expect(outcome.success).toBe(true);
        expect(await statusOf(orderId)).toBe(OrderStatus.canceled);
        await settleOutboxNudges();
        // The mug's 10.00 went back with staff's cancel; the withdrawal's record is the rest.
        const written = await returnRepository.findByOrderId(orderId);
        const withdrawal = written.find(({ reason }) => reason === 'withdrawal');
        expect(withdrawal).toMatchObject({ status: 'closed', refundAmount: '60.00', lines: [] });
        const payment = await paymentService.getForOrder(orderId, asAdmin());
        expect(payment.success && payment.data.amountRefunded).toBe('70.00');
    });

    it('cancels the whole order when the made-to-order group was canceled before the shop started', async () => {
        const { user, orderId, mugGroup } = await processingWithMadeToOrder();
        await forceOrderStatus(orderId, OrderStatus.paid);
        const canceled = await staffCancelGroup(orderId, mugGroup);
        expect(canceled.success).toBe(true);
        await forceOrderStatus(orderId, OrderStatus.processing);

        const outcome = await buyerWithdraws(user, orderId);

        expect(outcome.success).toBe(true);
        expect(await statusOf(orderId)).toBe(OrderStatus.canceled);
    });

    it('still cancels only the eligible groups while a made-to-order group is live', async () => {
        const { user, orderId } = await processingWithMadeToOrder();

        const outcome = await buyerWithdraws(user, orderId);

        expect(outcome.success).toBe(true);
        expect(await statusOf(orderId)).toBe(OrderStatus.processing);
        const groups = await fulfillmentOrdersOf(orderId);
        expect(groups.map(({ status }) => status)).toEqual(['canceled', 'open']);
    });

    it('cancels the groups it can and answers the refusal of the one that shipped meanwhile', async () => {
        const { user, orderId, shirtsGroup, preorderGroup, game } =
            await processingWithPreorderAndMadeToOrder();
        const read = deliveryService.remainderOptions.bind(deliveryService);
        // The preorder's units leave between the withdrawal reading the live groups and canceling them.
        jest.spyOn(deliveryService, 'remainderOptions').mockImplementationOnce(
            (...args: Parameters<typeof read>) =>
                read(...args).then(async (groups) => {
                    await setFirstLineShipped(preorderGroup, 2);
                    return groups;
                })
        );

        const outcome = await buyerWithdraws(user, orderId);

        expect(outcome.success).toBe(false);
        expect(await statusOf(orderId)).toBe(OrderStatus.processing);
        // The shirts' group went first and stays canceled and refunded; the shipped group did not.
        const groups = await fulfillmentOrdersOf(orderId);
        const statusOfGroup = (id: string) => groups.find(({ _id }) => String(_id) === id)?.status;
        expect(statusOfGroup(shirtsGroup)).toBe('canceled');
        expect(statusOfGroup(preorderGroup)).not.toBe('canceled');
        const payment = await paymentService.getForOrder(orderId, asAdmin());
        expect(payment.success && payment.data.amountRefunded).toBe('30.00');
        // The shipped units stay on the order, returnable.
        const shipped = await deliveryService.shippedQuantities(orderId);
        expect(shipped).toEqual([{ productId: String(game._id), quantity: 2 }]);
    });
});

describe('the record of a withdrawal says what the payment still had to give back', () => {
    it('names the total less a goodwill refund already made', async () => {
        const { user, orderId } = await paidOrder();
        await refundOrderPayment(orderId, asAdmin(), callerContextAs('admin'), { amount: '5.00' });
        await settleOutboxNudges();

        const outcome = await buyerWithdraws(user, orderId);
        await settleOutboxNudges();

        expect(outcome.success).toBe(true);
        const [written] = await returnRepository.findByOrderId(orderId);
        expect(written).toMatchObject({ refundAmount: '35.00' });
        const payment = await paymentService.getForOrder(orderId, asAdmin());
        expect(payment.success && payment.data.amountRefunded).toBe('40.00');
    });

    it('names zero when the whole payment was refunded already', async () => {
        const { user, orderId } = await paidOrder();
        await refundOrderPayment(orderId, asAdmin(), callerContextAs('admin'));
        await settleOutboxNudges();

        const outcome = await buyerWithdraws(user, orderId);

        expect(outcome.success).toBe(true);
        const [written] = await returnRepository.findByOrderId(orderId);
        expect(written).toMatchObject({ refundAmount: '0.00' });
    });

    it('names zero when an open refund and a lost chargeback take more than what is left', async () => {
        const { user, orderId } = await paidOrder();
        await openRefundOn(orderId, '30.00');
        await loseChargeback(orderId, '20.00');

        const outcome = await buyerWithdraws(user, orderId);

        expect(outcome.success).toBe(true);
        const [written] = await returnRepository.findByOrderId(orderId);
        expect(written).toMatchObject({ refundAmount: '0.00' });
    });

    it('names what is left after a chargeback the bank kept', async () => {
        const { user, orderId } = await paidOrder();
        await loseChargeback(orderId, '10.00');

        const outcome = await buyerWithdraws(user, orderId);

        expect(outcome.success).toBe(true);
        const [written] = await returnRepository.findByOrderId(orderId);
        expect(written).toMatchObject({ refundAmount: '30.00' });
    });

    it('names zero for an order nobody paid for', async () => {
        const user = await createUser({ email: 'unpaid-withdrawer@example.com' });
        const mug = await createProduct({ title: 'Mug', price: '10.00', onHand: 10 });
        const order = await createOrder(user, [toOrderItem(mug, 1)], {
            status: OrderStatus.pending
        });

        const outcome = await buyerWithdraws(user, String(order._id));

        expect(outcome.success).toBe(true);
        const [written] = await returnRepository.findByOrderId(String(order._id));
        expect(written).toMatchObject({ refundAmount: '0.00' });
    });
});
