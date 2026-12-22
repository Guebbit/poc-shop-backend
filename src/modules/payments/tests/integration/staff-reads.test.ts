/**
 * @module
 * The staff Payments page's three reads — the list, the refunds, and what needs attention — and
 * what each audience is sent. Real Mongo: the subject is that every `displayStatus` label the
 * server derives is the label its filter finds, that the provider's ids reach staff only, and that
 * a needs-attention row clears once its stored problem is fixed.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { createUser } from '@modules/users/tests/factories';
import { createProduct } from '@modules/products/tests/factories';
import { createOrder, toOrderItem } from '@modules/orders/tests/factories';
import { resetDomainEvents } from '@kernel/events';
import { PaymentAttentionKind, PaymentDisplayStatus, type PaymentAttentionItem } from '@types';
import { Types } from 'mongoose';
import type { PaymentDocument } from '@modules/payments/model';
import { paymentModel } from '@modules/payments/model';
import { paymentService } from '@modules/payments/services';
import { refundForOrder } from '@modules/payments/services/refunds';
import { markReconciled } from '@modules/payments/services/reconcile';
import { withEnvironmentOverrides } from '@tests/environment';
import paymentsModule from '@modules/payments/module';
import { registerCheckoutModules } from '@tests/checkout-modules';
import { asAdmin, asCustomer, asSupport, callerContextAs } from '@tests/callers';
import { asSuccess } from '@tests/response';
import { registerAuditSink, type AuditEntry } from '@infrastructure/observability/audit';
import { allAttention } from '@modules/payments/tests/factories';

setupTestDb();

/** The audit rows written since the test began. */
let audited: AuditEntry[] = [];

beforeEach(() => {
    registerCheckoutModules([paymentsModule]);
    audited = [];
    registerAuditSink((entry) => audited.push(entry));
});

afterEach(() => {
    resetDomainEvents();
});

/** A refund record as the schema wants it, with the fields a case varies. */
const refundRecord = (overrides: Record<string, unknown> = {}) => ({
    amount: '10.00',
    currency: 'EUR',
    status: 'succeeded',
    reason: 'goodwill',
    idempotencyKey: `key-${Math.random().toString(36).slice(2)}`,
    ...overrides
});

/**
 * A payment on a fresh order, with whatever stored fields a case needs.
 * @param overrides - fields for the payment document
 */
/** Keeps every seeded customer's email unique. */
let sequence = 0;

/** A stored payment; a case overrides only the field it reads on. */
const seedPayment = async (overrides: Record<string, unknown> = {}) => {
    sequence += 1;
    const user = await createUser({ email: `payer${String(sequence)}@example.com` });
    const product = await createProduct({ price: '50.00' });
    const order = await createOrder(user, [toOrderItem(product, 1)]);
    const payment = await paymentModel.create({
        orderId: order._id,
        userId: user._id,
        amount: '50.00',
        currency: 'EUR',
        status: 'succeeded',
        provider: 'fake',
        providerRef: `fake_pi_${String(order._id)}`,
        method: 'card',
        amountRefunded: '0.00',
        refunds: [],
        ...overrides
    });
    return { user, order, payment };
};

/** The id of a seeded row's payment, as the list reports it. */
const idOf = (row: { payment: PaymentDocument }) => String(row.payment._id);

/** Backdates `updatedAt`, which a save would otherwise stamp with now. */
const backdate = (payment: PaymentDocument, minutesAgo: number) =>
    paymentModel
        .updateOne(
            { _id: payment._id },
            { updatedAt: new Date(Date.now() - minutesAgo * 60_000) },
            { timestamps: false }
        )
        .exec();

/** The ids on the first page of a staff list, in order. */
const idsOf = (filters: Parameters<typeof paymentService.listPayments>[0]): Promise<string[]> =>
    paymentService
        .listPayments(filters, asAdmin())
        .then(({ items }) => items.map((item) => item.id));

/** The rows on the first page of a staff list and its total: [rows, total]. */
const listed = (filters: Parameters<typeof paymentService.listPayments>[0]) =>
    paymentService
        .listPayments(filters, asAdmin())
        .then(({ items, meta }) => [items.length, meta.totalItems]);

/** A payment whose one refund failed `hoursAgo` hours ago — a stale-refund problem. */
const staleRefund = (hoursAgo: number) =>
    seedPayment({
        amountRefunded: '10.00',
        refunds: [
            refundRecord({
                status: 'failed',
                createdAt: new Date(Date.now() - hoursAgo * 3_600_000)
            })
        ]
    });

/** The rows an attention read returns. */
const attentionRows = (): Promise<PaymentAttentionItem[]> =>
    allAttention().then(({ items }) => items);

/** One payment per label, keyed by the label it should read as. */
const seedEveryLabel = async (): Promise<Map<PaymentDisplayStatus, string>> => {
    const cases: [PaymentDisplayStatus, Record<string, unknown>][] = [
        [PaymentDisplayStatus.incomplete, { status: 'requires_action' }],
        [PaymentDisplayStatus.pending, { status: 'processing' }],
        [PaymentDisplayStatus.succeeded, {}],
        [
            PaymentDisplayStatus.refund_pending,
            { amountRefunded: '10.00', refunds: [refundRecord({ status: 'pending' })] }
        ],
        [
            PaymentDisplayStatus.partially_refunded,
            { amountRefunded: '10.00', refunds: [refundRecord()] }
        ],
        [
            PaymentDisplayStatus.refunded,
            { amountRefunded: '50.00', refunds: [refundRecord({ amount: '50.00' })] }
        ],
        [PaymentDisplayStatus.failed, { status: 'declined' }],
        [PaymentDisplayStatus.canceled, { status: 'canceled' }]
    ];
    const ids = new Map<PaymentDisplayStatus, string>();
    for (const [label, overrides] of cases) {
        const { payment } = await seedPayment(overrides);
        ids.set(label, String(payment._id));
    }
    return ids;
};

describe('listPayments by displayStatus', () => {
    it('finds, for every label, exactly the payment that derives to it', async () => {
        const ids = await seedEveryLabel();

        for (const [label, id] of ids) {
            const page = await paymentService.listPayments({ displayStatus: label }, asAdmin());

            expect(page.items.map((item) => item.id)).toEqual([id]);
            expect(page.items[0].displayStatus).toBe(label);
        }
    });
});

describe('listPayments rows carry the actions of the caller', () => {
    it('offers a refund only on money that arrived and is not all returned, hand settlement only on a pending hand-paid record, and never pay', async () => {
        const open = await seedPayment();
        const declined = await seedPayment({ status: 'declined' });
        const returned = await seedPayment({
            amountRefunded: '50.00',
            refunds: [refundRecord({ amount: '50.00' })]
        });

        const waiting = refundRecord({ amount: '20.00', status: 'pending' });
        const byHand = await seedPayment({
            provider: 'manual',
            providerRef: undefined,
            method: 'cash',
            amountRefunded: '20.00',
            refunds: [waiting]
        });

        const { items } = await paymentService.listPayments({}, asAdmin());
        const actionsOf = (row: { payment: PaymentDocument }) =>
            items.find((item) => item.id === idOf(row))?.actions;

        expect(actionsOf(open)).toEqual({
            pay: false,
            sync: false,
            refund: true,
            settleRefundByHand: [],
            cancelRefund: [],
            syncRefunds: true,
            reconcile: false,
            recordLateTransfer: false
        });
        expect(actionsOf(declined)).toEqual({
            pay: false,
            sync: false,
            refund: false,
            settleRefundByHand: [],
            cancelRefund: [],
            syncRefunds: false,
            reconcile: false,
            recordLateTransfer: false
        });
        expect(actionsOf(returned)).toEqual({
            pay: false,
            sync: false,
            refund: false,
            settleRefundByHand: [],
            cancelRefund: [],
            syncRefunds: true,
            reconcile: false,
            recordLateTransfer: false
        });
        // Only the pending record of a hand-paid payment is the operator's to mark returned.
        const storedPayment = await paymentModel.findById(idOf(byHand));
        const [stored] = storedPayment?.refunds ?? [];
        expect(actionsOf(byHand)).toEqual({
            pay: false,
            sync: false,
            refund: true,
            settleRefundByHand: [String(stored._id)],
            cancelRefund: [String(stored._id)],
            syncRefunds: false,
            reconcile: false,
            recordLateTransfer: false
        });
    });
});

describe('listPayments filters and sort', () => {
    it('narrows by method, provider, amount range, order id and reference', async () => {
        const card = await seedPayment({ amount: '50.00' });
        const cash = await seedPayment({
            amount: '120.00',
            method: 'cash',
            provider: 'manual',
            providerRef: undefined,
            reference: 'RCPT-9'
        });

        expect(await idsOf({ method: 'cash' })).toEqual([String(cash.payment._id)]);
        expect(await idsOf({ provider: 'fake' })).toEqual([String(card.payment._id)]);
        expect(await idsOf({ amountMin: '100.00' })).toEqual([String(cash.payment._id)]);
        expect(await idsOf({ amountMax: '60.00' })).toEqual([String(card.payment._id)]);
        expect(await idsOf({ orderId: String(card.order._id) })).toEqual([
            String(card.payment._id)
        ]);
        expect(await idsOf({ reference: 'RCPT-9' })).toEqual([String(cash.payment._id)]);
    });

    it('compares a reference as written, in the page and the total, whatever the sort', async () => {
        await seedPayment({ method: 'cash', provider: 'manual', reference: 'RCPT-9' });
        expect(await listed({ reference: 'rcpt-9', sort: ['-createdAt'] })).toEqual([0, 0]);
        expect(await listed({ reference: 'rcpt-9' })).toEqual([0, 0]);
        expect(await listed({ reference: 'RCPT-9', sort: ['-createdAt'] })).toEqual([1, 1]);
    });

    it('narrows by creation date and by the date offline money arrived', async () => {
        const old = await seedPayment({
            method: 'cash',
            receivedAt: new Date('2026-01-10T10:00:00Z'),
            createdAt: new Date('2026-01-10T10:00:00Z')
        });
        await seedPayment();

        const created = await paymentService.listPayments(
            { createdTo: '2026-02-01T00:00:00Z' },
            asAdmin()
        );
        const received = await paymentService.listPayments(
            { receivedFrom: '2026-01-01T00:00:00Z' },
            asAdmin()
        );

        expect(created.items.map((item) => item.id)).toEqual([String(old.payment._id)]);
        expect(received.items.map((item) => item.id)).toEqual([String(old.payment._id)]);
    });

    it('sorts by amount, either way', async () => {
        await seedPayment({ amount: '30.00' });
        await seedPayment({ amount: '90.00' });
        await seedPayment({ amount: '60.00' });

        const asc = await paymentService.listPayments({ sort: ['amount'] }, asAdmin());
        const desc = await paymentService.listPayments({ sort: ['-amount'] }, asAdmin());

        expect(asc.items.map((item) => item.amount)).toEqual(['30.00', '60.00', '90.00']);
        expect(desc.items.map((item) => item.amount)).toEqual(['90.00', '60.00', '30.00']);
    });

    it('sorts by the transfer deadline, a payment with none counting as the earliest', async () => {
        const hour = 3_600_000;
        const late = await seedPayment({
            method: 'bank_transfer',
            payBy: new Date(Date.now() + 72 * hour)
        });
        const soon = await seedPayment({
            method: 'bank_transfer',
            payBy: new Date(Date.now() + 5 * hour)
        });
        const none = await seedPayment();

        expect(await idsOf({ sort: ['payBy'] })).toEqual([idOf(none), idOf(soon), idOf(late)]);
        expect(await idsOf({ sort: ['-payBy'] })).toEqual([idOf(late), idOf(soon), idOf(none)]);
    });

    it("composes each row with its order's number and email", async () => {
        const { order } = await seedPayment();

        const { items } = await paymentService.listPayments({}, asAdmin());

        expect(items[0]).toMatchObject({ orderNumber: order.orderNumber, email: order.email });
    });
});

describe('what each audience is sent', () => {
    it('gives staff the provider ids and a failure reason, and the payer none of them', async () => {
        const { user, order } = await seedPayment({
            amountRefunded: '10.00',
            refunds: [
                refundRecord({
                    status: 'failed',
                    providerRefundRef: 're_1',
                    failureReason: 'lost_or_stolen_card'
                })
            ]
        });
        const orderId = String(order._id);

        const staff = asSuccess(await paymentService.getForOrder(orderId, asAdmin())).data;
        const payer = asSuccess(
            await paymentService.getForOrder(orderId, asCustomer(user.id))
        ).data;
        const { items } = await paymentService.listPayments({}, asAdmin());
        const [listed] = items;

        for (const payment of [staff, listed]) {
            expect(payment.providerRef).toBe(`fake_pi_${orderId}`);
            expect(payment.refunds[0]).toMatchObject({
                providerRefundRef: 're_1',
                failureReason: 'lost_or_stolen_card'
            });
        }
        expect(payer).not.toHaveProperty('providerRef');
        expect(JSON.stringify(payer)).not.toMatch(/re_1|lost_or_stolen_card/);
    });
});

describe('listRefunds', () => {
    it('lists one row per refund across payments, newest first, filtered', async () => {
        const first = await seedPayment({
            amountRefunded: '10.00',
            refunds: [refundRecord({ createdAt: new Date('2026-03-01T00:00:00Z') })]
        });
        const second = await seedPayment({
            amountRefunded: '30.00',
            refunds: [
                refundRecord({
                    status: 'failed',
                    reason: 'return',
                    amount: '20.00',
                    createdAt: new Date('2026-04-01T00:00:00Z')
                }),
                refundRecord({ amount: '10.00', createdAt: new Date('2026-02-01T00:00:00Z') })
            ]
        });

        const all = await paymentService.listRefunds({});
        const failed = await paymentService.listRefunds({ status: 'failed' });
        const early = await paymentService.listRefunds({
            createdTo: new Date('2026-02-15T00:00:00Z')
        });

        expect(all.items.map((row) => row.createdAt.slice(0, 10))).toEqual([
            '2026-04-01',
            '2026-03-01',
            '2026-02-01'
        ]);
        expect(all.items[0]).toMatchObject({
            paymentId: String(second.payment._id),
            orderId: String(second.order._id),
            reason: 'return'
        });
        expect(all.meta.totalItems).toBe(3);
        expect(failed.items).toHaveLength(1);
        expect(early.items.map((row) => row.paymentId)).toEqual([String(second.payment._id)]);
        expect(String(first.payment._id)).not.toBe(String(second.payment._id));
    });
});

describe('listAttention', () => {
    it('lists a stale provider refund, and drops it once the sweep has finished it', () =>
        withEnvironmentOverrides({ NODE_PAYMENT_REFUND_RETRY_MINUTES: '0' }, async () => {
            const { payment } = await seedPayment({
                amountRefunded: '10.00',
                refunds: [
                    refundRecord({
                        status: 'failed',
                        failureReason: 'provider_unavailable',
                        createdAt: new Date(Date.now() - 3 * 3_600_000)
                    })
                ]
            });
            await backdate(payment, 180);

            const before = await allAttention();
            expect(before.items).toEqual([
                expect.objectContaining({
                    kind: 'stale_refund',
                    paymentId: String(payment._id),
                    failureReason: 'provider_unavailable'
                })
            ]);

            expect(await paymentService.retryOpenRefunds()).toBe(1);
            expect(await attentionRows()).toEqual([]);
        }));

    it('shows the legal deadline of a stale provider refund, and none for a goodwill one', () =>
        withEnvironmentOverrides({ NODE_PAYMENT_REFUND_RETRY_MINUTES: '0' }, async () => {
            const dueBy = new Date(Date.now() + 5 * 86_400_000);
            const stale = {
                status: 'failed',
                failureReason: 'provider_unavailable',
                createdAt: new Date(Date.now() - 3 * 3_600_000)
            };
            const legal = await seedPayment({
                amountRefunded: '10.00',
                refunds: [refundRecord({ ...stale, dueBy, dueRule: 'withdrawal' })]
            });
            const goodwill = await seedPayment({
                amountRefunded: '10.00',
                refunds: [refundRecord(stale)]
            });
            await backdate(legal.payment, 180);
            await backdate(goodwill.payment, 180);

            const rows = await attentionRows();
            const rowOf = (paymentId: unknown) =>
                rows.find((row) => row.paymentId === String(paymentId));

            expect(rowOf(legal.payment._id)).toMatchObject({
                kind: 'stale_refund',
                refundDueBy: dueBy.toISOString(),
                refundDueRule: 'withdrawal'
            });
            expect(rowOf(goodwill.payment._id)).not.toHaveProperty('refundDueBy');
            expect(rowOf(goodwill.payment._id)).not.toHaveProperty('refundDueRule');
        }));

    it(
        'pages the oldest problem first and counts the whole kind, with nothing cut after a limit',
        () =>
            withEnvironmentOverrides({ NODE_PAYMENT_REFUND_RETRY_MINUTES: '0' }, async () => {
                // Oldest of all, then 100 younger ones: 101 in the kind, the 101st is on page 2.
                const oldest = await staleRefund(500);
                await Promise.all(
                    Array.from({ length: 100 }, (_, index) => staleRefund(index + 1))
                );

                const first = await paymentService.listAttention(
                    PaymentAttentionKind.stale_refund,
                    {
                        page: 1,
                        pageSize: 100
                    }
                );
                const second = await paymentService.listAttention(
                    PaymentAttentionKind.stale_refund,
                    { page: 2, pageSize: 100 }
                );

                expect(first.items).toHaveLength(100);
                expect(first.meta).toMatchObject({ totalItems: 101, totalPages: 2 });
                const sinces = first.items.map(({ since }) => since);
                expect(sinces).toEqual(sinces.toSorted());
                expect(first.items[0]).toMatchObject({ paymentId: String(oldest.payment._id) });
                expect(second.items).toHaveLength(1);
            }),
        60_000
    );

    it('leaves a refund still inside the threshold alone', async () => {
        await seedPayment({
            amountRefunded: '10.00',
            refunds: [refundRecord({ status: 'pending' })]
        });

        expect(await attentionRows()).toEqual([]);
    });

    it('shows a refund owed by hand on a manual payment at any age', async () => {
        const { payment } = await seedPayment({
            provider: 'manual',
            providerRef: undefined,
            method: 'cash',
            amountRefunded: '50.00',
            refunds: [refundRecord({ amount: '50.00', status: 'pending' })]
        });

        expect(await attentionRows()).toEqual([
            expect.objectContaining({
                kind: 'manual_refund_owed',
                paymentId: String(payment._id)
            })
        ]);
    });

    it('shows a canceled hand-paid order as owed by hand, once, until an operator confirms it', async () => {
        const { order } = await seedPayment({
            provider: 'manual',
            providerRef: undefined,
            method: 'cash'
        });
        const orderId = String(order._id);

        /**
         * The cancel's own refund listener: nobody can say the cash went back, so it only
         * opens the record. A redelivery of the same event writes nothing more.
         */
        await refundForOrder(orderId);
        await refundForOrder(orderId);

        expect(await attentionRows()).toEqual([
            expect.objectContaining({
                kind: 'manual_refund_owed',
                orderId,
                amount: '50.00',
                currency: 'EUR'
            })
        ]);

        const owed = await paymentModel.findOne({ orderId: order._id });
        await paymentService.settleRefundByHand(
            String(owed!._id),
            String(owed!.refunds[0]._id),
            asAdmin(),
            callerContextAs('admin')
        );
        expect(await attentionRows()).toEqual([]);
    });
});

describe('methodMix', () => {
    it('groups the payments that took money by method and provider, and skips the rest', async () => {
        await seedPayment({ amount: '50.00' });
        await seedPayment({
            amount: '30.00',
            amountRefunded: '30.00',
            refunds: [refundRecord({ amount: '30.00' })]
        });
        await seedPayment({
            amount: '20.00',
            method: 'cash',
            provider: 'manual',
            providerRef: undefined
        });
        // Never took money.
        await seedPayment({ amount: '99.00', status: 'declined' });
        await seedPayment({ amount: '99.00', status: 'requires_confirmation' });

        const rows = await paymentService.methodMix({
            from: new Date(Date.now() - 3_600_000),
            to: new Date(Date.now() + 3_600_000),
            interval: 'day',
            timeZone: 'Europe/Rome'
        });

        expect(rows.toSorted((a, b) => a.method.localeCompare(b.method))).toEqual([
            { method: 'card', provider: 'fake', currency: 'EUR', payments: 2, amount: 8000 },
            { method: 'cash', provider: 'manual', currency: 'EUR', payments: 1, amount: 2000 }
        ]);
    });
});

/** A payment refunded past what was paid: 50.00 paid, 65.00 returned, the latest settled `daysAgo` days ago. */
const overRefunded = (daysAgo: number, overrides: Record<string, unknown> = {}) =>
    seedPayment({
        amountRefunded: '65.00',
        refunds: [
            refundRecord({
                amount: '50.00',
                settledAt: new Date(Date.now() - daysAgo * 86_400_000)
            }),
            refundRecord({
                amount: '15.00',
                settledAt: new Date(Date.now() - (daysAgo - 0.5) * 86_400_000)
            })
        ],
        ...overrides
    });

/** A payment holding one dispute, opened `index + 1` minutes ago. */
const storedWithDispute = (index: number, status: string) => ({
    orderId: new Types.ObjectId(),
    amount: '50.00',
    currency: 'EUR',
    status: 'succeeded',
    provider: 'fake',
    providerRef: `fake_pi_dispute_${String(index)}`,
    method: 'card',
    amountRefunded: '0.00',
    disputes: [
        {
            disputeRef: `dp_${String(index)}`,
            kind: 'chargeback',
            status,
            reason: 'fraudulent',
            amount: '50.00',
            currency: 'EUR',
            fundsWithdrawn: true,
            openedAt: new Date(Date.now() - (index + 1) * 60_000),
            observedAt: new Date()
        }
    ]
});

describe('the attention list, one kind at a time', () => {
    it('pages over_refunded, oldest first, with the kind total', async () => {
        const oldest = await overRefunded(9);
        const middle = await overRefunded(5);
        const youngest = await overRefunded(2);

        const first = await paymentService.listAttention(PaymentAttentionKind.over_refunded, {
            page: 1,
            pageSize: 2
        });
        const second = await paymentService.listAttention(PaymentAttentionKind.over_refunded, {
            page: 2,
            pageSize: 2
        });

        expect(first.items.map(({ paymentId }) => paymentId)).toEqual([
            String(oldest.payment._id),
            String(middle.payment._id)
        ]);
        expect(first.meta).toMatchObject({ page: 1, pageSize: 2, totalItems: 3, totalPages: 2 });
        expect(second.items.map(({ paymentId }) => paymentId)).toEqual([
            String(youngest.payment._id)
        ]);
        expect(first.items[0]).toMatchObject({ amount: '65.00', exceedsBy: '15.00' });
    });

    it('returns the one dispute that needs an answer among 100 under review', async () => {
        // The one needing an answer is the youngest, so a cap taken before the filter would drop it.
        await paymentModel.insertMany([
            ...Array.from({ length: 100 }, (_, index) =>
                storedWithDispute(index + 1, 'under_review')
            ),
            storedWithDispute(0, 'needs_response')
        ]);

        const page = await paymentService.listAttention(
            PaymentAttentionKind.dispute_needs_response,
            { page: 1, pageSize: 10 }
        );

        expect(page.items).toEqual([expect.objectContaining({ disputeId: 'dp_0' })]);
        expect(page.meta.totalItems).toBe(1);
    });

    it('counts every kind, a zero sent as zero, and each count is its list total', async () => {
        await overRefunded(3);
        await overRefunded(2);
        await seedPayment({
            provider: 'manual',
            providerRef: undefined,
            method: 'cash',
            amountRefunded: '50.00',
            refunds: [refundRecord({ amount: '50.00', status: 'pending' })]
        });

        const { items } = await paymentService.attentionCounts();

        expect(items.map(({ kind }) => kind)).toEqual(Object.values(PaymentAttentionKind));
        const countOf = (kind: PaymentAttentionKind) =>
            items.find((row) => row.kind === kind)?.count;
        expect(countOf(PaymentAttentionKind.over_refunded)).toBe(2);
        expect(countOf(PaymentAttentionKind.manual_refund_owed)).toBe(1);
        expect(countOf(PaymentAttentionKind.stale_refund)).toBe(0);
        for (const { kind, count } of items) {
            const { meta } = await paymentService.listAttention(kind, {});
            expect(meta.totalItems).toBe(count);
        }
    });

    it('shows an open refund an outside refund left no room for as its own row only', async () => {
        const { payment } = await seedPayment({
            amountRefunded: '60.00',
            refunds: [
                refundRecord({ amount: '50.00', providerRefundRef: 're_outside' }),
                refundRecord({
                    amount: '10.00',
                    status: 'failed',
                    failureReason: 'declined',
                    createdAt: new Date(Date.now() - 3_600_000)
                })
            ]
        });

        const exceeding = await paymentService.listAttention(
            PaymentAttentionKind.refund_exceeds_remaining,
            {}
        );
        const refused = await paymentService.listAttention(PaymentAttentionKind.refused_refund, {});

        expect(exceeding.items).toEqual([
            expect.objectContaining({ paymentId: String(payment._id), exceedsBy: '10.00' })
        ]);
        expect(refused.items).toEqual([]);
        const rows = await attentionRows();
        expect(rows.map(({ kind }) => kind)).toEqual(['refund_exceeds_remaining']);
    });
});

/** A fresh staff account id: the stamp's `reconciledBy` is a stored reference. */
const staffId = (): string => String(new Types.ObjectId());

/** Staff reconcile a payment, as the route does. */
const reconcile = (paymentId: string, id = staffId()) =>
    markReconciled(
        paymentId,
        'checked in the dashboard',
        asAdmin(id),
        callerContextAs('admin', id)
    );

describe('markReconciled', () => {
    it('stamps the excess, clears the payment from its list and its count, and offers no second reconcile', async () => {
        const { payment } = await overRefunded(4);
        const paymentId = String(payment._id);
        const id = staffId();

        const reconciled = asSuccess(await reconcile(paymentId, id));

        expect(reconciled.data).toMatchObject({ reconciledBy: expect.anything() });
        expect(String(reconciled.data.reconciledBy)).toBe(id);
        expect(reconciled.data.reconciledAmount).toBe('15.00');
        expect(reconciled.data.reconciledAt).toBeInstanceOf(Date);
        expect(await attentionRows()).toEqual([]);
        const counts = await paymentService.attentionCounts();
        expect(counts.items.find(({ kind }) => kind === 'over_refunded')?.count).toBe(0);
        const view = asSuccess(await paymentService.getById(paymentId, asAdmin()));
        expect(view.data.actions?.reconcile).toBe(false);
        expect(view.data).toMatchObject({ reconciledAmount: '15.00' });
    });

    it('writes one audit row naming the payment, the excess and the reason', async () => {
        const { payment, order } = await overRefunded(4);
        const paymentId = String(payment._id);

        asSuccess(await reconcile(paymentId));

        const rows = audited.filter(({ action }) => action === 'payment.reconciled');
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({
            targetType: 'order',
            targetId: String(order._id),
            metadata: { paymentId, excess: '15.00', reason: 'checked in the dashboard' }
        });
    });

    it('refuses a payment that is not refunded past what was paid, and one already reconciled, with PAYMENT_NOT_RECONCILABLE', async () => {
        const fine = await seedPayment({
            amountRefunded: '50.00',
            refunds: [refundRecord({ amount: '50.00' })]
        });
        const over = await overRefunded(4);

        expect(await reconcile(String(fine.payment._id))).toMatchObject({
            success: false,
            status: 409,
            errors: [expect.objectContaining({ code: 'PAYMENT_NOT_RECONCILABLE' })]
        });
        asSuccess(await reconcile(String(over.payment._id)));
        expect(await reconcile(String(over.payment._id))).toMatchObject({
            success: false,
            status: 409
        });
    });

    it('answers 404 for a payment that does not exist', async () => {
        expect(await reconcile(String(new Types.ObjectId()))).toMatchObject({
            success: false,
            status: 404
        });
    });

    it('puts the payment back on the list when a later refund grows the excess past the stamp', async () => {
        const { payment } = await overRefunded(4);
        const paymentId = String(payment._id);
        asSuccess(await reconcile(paymentId));
        expect(await attentionRows()).toEqual([]);

        // Another dashboard refund of 5.00: the excess is 20.00 now, the stamp covered 15.00.
        await paymentModel
            .updateOne(
                { _id: payment._id },
                {
                    amountRefunded: '70.00',
                    $push: {
                        refunds: refundRecord({ amount: '5.00', settledAt: new Date() })
                    }
                }
            )
            .exec();

        expect(await attentionRows()).toEqual([
            expect.objectContaining({ kind: 'over_refunded', paymentId, exceedsBy: '20.00' })
        ]);
        const view = asSuccess(await paymentService.getById(paymentId, asAdmin()));
        expect(view.data.actions?.reconcile).toBe(true);
        asSuccess(await reconcile(paymentId));
        expect(await attentionRows()).toEqual([]);
    });

    it('offers reconcile to a caller holding updateAll:Payment and to nobody else', async () => {
        const { payment } = await overRefunded(4);
        const paymentId = String(payment._id);
        const as = async (caller: Parameters<typeof paymentService.getById>[1]) =>
            asSuccess(await paymentService.getById(paymentId, caller)).data.actions?.reconcile;

        expect(await as(asAdmin())).toBe(true);
        expect(await as(asSupport())).toBe(false);
    });
});
