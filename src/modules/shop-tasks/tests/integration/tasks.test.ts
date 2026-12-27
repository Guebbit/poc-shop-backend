/**
 * @module
 * The shop's to-dos, driven the way production drives them: the real modules registered, a
 * payment, stock or delivery event emitted (with the `eventId` the outbox stamps), the task read
 * back from storage and the staff's bell and mail at the other end. Pins each opener and each
 * clearer, the screen each alert opens, who is told, and the delay rule's reach. The engine's own
 * rules (dedup, replays, staff closing first) are tested in `tasks`.
 */

import { Types } from 'mongoose';
import { setupTestDb } from '@tests/setup-test-db';
import { asRole, callerContextAs } from '@tests/callers';
import { setEnvironment } from '@tests/environment';
import { createUser } from '@modules/users/tests/factories';
import { enqueueEmail } from '@infrastructure/adapters/mailer';
import { DEPLOYMENT_TENANT_ID } from '@kernel/access/tenant';
import { emitDomainEvent, resetDomainEvents } from '@kernel/events';
import type { DomainEventMap } from '@kernel/events';
import { callerInScope } from '@kernel/permissions';
import { settleOutboxNudges } from '@kernel/outbox';
import { registerModules } from '@kernel/registry';
import { notificationsService } from '@modules/notifications';
import { paymentAttentionMinutes, paymentService } from '@modules/payments';
import { invoicingService } from '@modules/invoicing';
import { shopTimezone } from '@modules/shop';
import { dayInZone } from '@domain-primitives/time';
import { findAllTasks } from '@modules/tasks/tests/factories';
import { createPurchaseHold } from '@modules/orders/tests/factories';
import { orderService } from '@modules/orders';
import { taskService } from '@modules/tasks';
import { RefundFailureReason, TaskKind, TaskReason, TaskResolution, TaskStatus } from '@types';
import type { TaskDocument } from '@modules/tasks';
import { enabledModules } from '../../../../modules';

// The queue, not the mail: opening a task tells the staff who work it.
jest.mock('@infrastructure/adapters/mailer', () => ({
    __esModule: true,
    enqueueEmail: jest.fn()
}));

/** Stands in for the mail queue; the cases assert which mail was enqueued. */
const mockEnqueueEmail = enqueueEmail as jest.MockedFunction<typeof enqueueEmail>;

setupTestDb();

/** A payment that exists as an id: the system reads it back as an ObjectId. */
const PAYMENT = new Types.ObjectId().toString();

/** An order that exists as an id: the system reads it back as an ObjectId to mail its buyer. */
const ORDER = new Types.ObjectId().toString();

/** A `payment.amount_mismatch` payload: the provider collected another amount than the one frozen. */
const MISMATCH_PAYLOAD: DomainEventMap['payment.amount_mismatch'] = {
    paymentId: PAYMENT,
    orderId: ORDER,
    fields: ['amount'],
    expected: { amount: '50.00', currency: 'EUR' },
    received: { amount: '45.00', currency: 'EUR', paymentId: PAYMENT }
};

/** A return that exists as an id. */
const RETURN = new Types.ObjectId().toString();

/** Counter behind the outbox row ids the cases hand out. */
let eventCounter = 0;

/** A fresh outbox row id, as the relay would stamp one. */
const nextEventId = () => `event-${String(++eventCounter)}`;

beforeEach(() => {
    mockEnqueueEmail.mockReset();
    mockEnqueueEmail.mockResolvedValue(undefined);
    setEnvironment({ NODE_SUPPORT_EMAIL: 'desk@example.com', NODE_LEGAL_COUNTRY: 'IT' });
    resetDomainEvents();
    registerModules(enabledModules);
});

afterEach(() => {
    resetDomainEvents();
    jest.restoreAllMocks();
});

/** Every task in storage, oldest first. */
const allTasks = findAllTasks;

/** The one task in storage. */
const onlyTask = () =>
    allTasks().then((tasks) => {
        expect(tasks).toHaveLength(1);
        return tasks[0];
    });

/** Why each task was opened, oldest first. */
const reasons = () => allTasks().then((tasks) => tasks.map((task) => task.review?.reason));

/** A task's records, as `[type, id]` pairs. */
const linksOf = (task: TaskDocument) => task.links?.map(({ type, id }) => [type, id]);

/** A review's figures. */
const figuresOf = (task: TaskDocument) =>
    task.review && 'params' in task.review ? task.review.params : undefined;

/** The refund event payload the cases publish. */
const REFUND = {
    paymentId: PAYMENT,
    orderId: ORDER,
    refundId: 'ref1',
    amount: '10.00',
    currency: 'EUR'
};

/** The refund-reversed event payload the cases publish. */
const REVERSAL: DomainEventMap['payment.refund_reversed'] = {
    ...REFUND,
    failureReason: RefundFailureReason.declined
};

/** The refund-unrecorded event payload the cases publish. */
const UNRECORDED: DomainEventMap['payment.refund_unrecorded'] = {
    paymentId: PAYMENT,
    orderId: ORDER,
    refundRef: 're_dashboard_1',
    amount: '30.00',
    currency: 'EUR',
    reason: 'lost_race'
};

/** A return whose refund the payment could not give in full, as the cases publish it. */
const SHORT: DomainEventMap['payment.return_refund_short'] = {
    returnId: RETURN,
    orderId: ORDER,
    asked: '100.00',
    opened: '70.00',
    currency: 'EUR',
    cause: 'used_up'
};

/** An order canceled with the cause and refund the cases vary. */
const CANCELED = { orderId: ORDER } as const;

/** A refund the credit note could not cover in full. */
const CREDIT_SHORT: DomainEventMap['invoicing.credit_note_short'] = {
    orderId: ORDER,
    paymentId: PAYMENT,
    refundId: 'ref1',
    asked: '30.00',
    credited: '10.00',
    uncovered: '20.00',
    currency: 'EUR',
    byHandNotes: []
};

/** A refund's note that may repeat a note staff issued by hand. */
const DOUBLED: DomainEventMap['invoicing.credited_twice'] = {
    orderId: ORDER,
    currency: 'EUR',
    notes: [
        {
            number: '2031-000001',
            issuedAt: '2031-01-02T10:00:00.000Z',
            total: '15.00',
            byHand: true,
            reversible: true
        }
    ],
    units: [{ title: 'Book', credited: 2, back: 1 }]
};

/** An invoice the e-invoice network refused. */
const REJECTED: DomainEventMap['invoicing.einvoice_rejected'] = {
    orderId: ORDER,
    documentId: new Types.ObjectId().toString(),
    number: '2031-000007',
    rejection: 'never_issued'
};

/** A reissue that needed an adjustment line. */
const REISSUED: DomainEventMap['invoicing.invoice_reissued_adjusted'] = {
    orderId: ORDER,
    replacedInvoiceId: new Types.ObjectId().toString(),
    invoiceId: new Types.ObjectId().toString(),
    number: '2031-000008',
    adjustments: [{ category: 'S', rate: 0.1, amount: '-50.00' }],
    currency: 'EUR'
};

/** A category fix refused, with a goodwill note on the row. */
const BLOCKED: DomainEventMap['invoicing.line_category_blocked'] = {
    orderId: ORDER,
    invoiceId: new Types.ObjectId().toString(),
    invoiceNumber: '2031-000008',
    productId: new Types.ObjectId().toString(),
    category: 'Z',
    title: 'Lamp',
    rate: 0.22,
    currency: 'EUR',
    notes: [
        {
            id: new Types.ObjectId().toString(),
            number: 'CN-1',
            amount: '20.00',
            total: '30.00',
            reversible: true
        }
    ]
};

/** A line paid as taxed whose class went to 0 %. */
const UNRESOLVED: DomainEventMap['order.line_category_unresolved'] = {
    orderId: ORDER,
    lines: [
        { productId: new Types.ObjectId().toString(), taxClass: 'reduced', zeroSince: '2030-12-01' }
    ],
    paidOn: '2031-01-02'
};

/** A stamped invoice to a buyer outside Italy that SdI will not carry. */
const STAMPED: DomainEventMap['invoicing.stamp_outside_sdi'] = {
    orderId: ORDER,
    documentId: new Types.ObjectId().toString(),
    number: '2031-000009',
    documentKind: 'invoice'
};

/** The dispute-opened event payload the cases publish. */
const DISPUTE: DomainEventMap['payment.dispute_opened'] = {
    paymentId: PAYMENT,
    orderId: ORDER,
    disputeId: 'dp1',
    kind: 'chargeback',
    status: 'needs_response',
    reason: 'fraudulent',
    amount: '10.00',
    currency: 'EUR',
    fundsWithdrawn: true,
    evidenceDueBy: '2031-01-10T00:00:00.000Z'
};

/** The fulfillment-delayed event payload the cases publish. */
const DELAY: DomainEventMap['fulfillment_order.delayed'] = {
    orderId: ORDER,
    orderNumber: '2026-000041',
    fulfillmentOrderId: 'fo1',
    titles: ['Mug'],
    agreedAt: '2031-02-01T00:00:00.000Z',
    promisedAt: '2031-02-01T00:00:00.000Z',
    shipCountry: 'US',
    reason: 'due'
};

/** Each opener: the event, the reason it opens, its set, and the screen that does the work. */
const OPENERS = [
    [
        'payment.refund_owed_by_hand',
        () => emitDomainEvent('payment.refund_owed_by_hand', REFUND, { eventId: nextEventId() }),
        TaskReason.manual_refund_owed,
        'PaymentRefunding',
        'sales/payments?tab=attention'
    ],
    [
        'payment.refund_failed (final)',
        () =>
            emitDomainEvent(
                'payment.refund_failed',
                { ...REFUND, failureReason: 'declined', final: true },
                { eventId: nextEventId() }
            ),
        TaskReason.refund_refused,
        'PaymentRefunding',
        'sales/payments?tab=attention'
    ],
    [
        'payment.refund_reversed',
        () => emitDomainEvent('payment.refund_reversed', REVERSAL, { eventId: nextEventId() }),
        TaskReason.refund_reversed,
        'PaymentRefunding',
        'sales/payments?tab=attention'
    ],
    [
        'payment.amount_mismatch',
        () =>
            emitDomainEvent('payment.amount_mismatch', MISMATCH_PAYLOAD, {
                eventId: nextEventId()
            }),
        TaskReason.amount_mismatch,
        'AuditDisplay',
        'sales/payments'
    ],
    [
        'payment.refund_unrecorded',
        () => emitDomainEvent('payment.refund_unrecorded', UNRECORDED, { eventId: nextEventId() }),
        TaskReason.refund_unrecorded,
        'PaymentRefunding',
        'sales/payments?tab=attention'
    ],
    [
        'payment.return_refund_short',
        () => emitDomainEvent('payment.return_refund_short', SHORT, { eventId: nextEventId() }),
        TaskReason.return_refund_short,
        'ReturnReceiving',
        `returns/${RETURN}`
    ],
    [
        'payment.dispute_opened',
        () => emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() }),
        TaskReason.dispute_needs_proof,
        'PaymentRefunding',
        'sales/payments?tab=attention'
    ],
    [
        'inventory.hold_orphaned',
        () =>
            emitDomainEvent(
                'inventory.hold_orphaned',
                { orderId: ORDER },
                { eventId: nextEventId() }
            ),
        TaskReason.paid_without_hold,
        'InventoryManagement',
        `orders/${ORDER}`
    ],
    [
        'order.tax_rate_missing',
        () =>
            emitDomainEvent(
                'order.tax_rate_missing',
                { taxClasses: ['reduced'] },
                { eventId: nextEventId() }
            ),
        TaskReason.tax_rate_missing,
        'TaxRuleManagement',
        'tax-rules'
    ],
    [
        'invoicing.credit_note_short',
        () =>
            emitDomainEvent('invoicing.credit_note_short', CREDIT_SHORT, {
                eventId: nextEventId()
            }),
        TaskReason.credit_note_short,
        'CreditNoteIssuing',
        `orders/${ORDER}`
    ],
    [
        'invoicing.credited_twice',
        () => emitDomainEvent('invoicing.credited_twice', DOUBLED, { eventId: nextEventId() }),
        TaskReason.credited_twice,
        'CreditNoteIssuing',
        `orders/${ORDER}`
    ],
    [
        'invoicing.einvoice_rejected',
        () => emitDomainEvent('invoicing.einvoice_rejected', REJECTED, { eventId: nextEventId() }),
        TaskReason.einvoice_rejected,
        'OrderEditing',
        `orders/${ORDER}`
    ],
    [
        'cart.digital_cross_border_paused',
        () =>
            emitDomainEvent(
                'cart.digital_cross_border_paused',
                { year: 2031, reason: 'stop_mark' },
                { eventId: nextEventId() }
            ),
        TaskReason.digital_cross_border_paused,
        'InvoicingSettingManagement',
        'invoicing/settings'
    ],
    [
        'invoicing.digital_cross_border_near_pause',
        () =>
            emitDomainEvent(
                'invoicing.digital_cross_border_near_pause',
                {
                    orderId: ORDER,
                    year: 2031,
                    count: '8100.00',
                    stopMark: '9000.00',
                    currency: 'EUR'
                },
                { eventId: nextEventId() }
            ),
        TaskReason.digital_cross_border_near_pause,
        'InvoicingSettingManagement',
        'invoicing/settings'
    ],
    [
        'payment.digital_country_unverified',
        () =>
            emitDomainEvent(
                'payment.digital_country_unverified',
                { orderId: ORDER, paymentId: PAYMENT },
                { eventId: nextEventId() }
            ),
        TaskReason.digital_country_unverified,
        'OrderEditing',
        `orders/${ORDER}`
    ],
    [
        'invoicing.invoice_reissued_adjusted',
        () =>
            emitDomainEvent('invoicing.invoice_reissued_adjusted', REISSUED, {
                eventId: nextEventId()
            }),
        TaskReason.invoice_reissue_review,
        'CreditNoteIssuing',
        `orders/${ORDER}`
    ],
    [
        'invoicing.line_category_blocked',
        () =>
            emitDomainEvent('invoicing.line_category_blocked', BLOCKED, {
                eventId: nextEventId()
            }),
        TaskReason.line_category_blocked,
        'CreditNoteIssuing',
        `orders/${ORDER}`
    ],
    [
        'order.line_category_unresolved',
        () =>
            emitDomainEvent('order.line_category_unresolved', UNRESOLVED, {
                eventId: nextEventId()
            }),
        TaskReason.tax_category_review,
        'CreditNoteIssuing',
        `orders/${ORDER}`
    ],
    [
        'invoicing.stamp_outside_sdi',
        () => emitDomainEvent('invoicing.stamp_outside_sdi', STAMPED, { eventId: nextEventId() }),
        TaskReason.stamp_outside_sdi,
        'CreditNoteIssuing',
        `orders/${ORDER}`
    ],
    [
        'fulfillment_order.delayed (US)',
        () => emitDomainEvent('fulfillment_order.delayed', DELAY, { eventId: nextEventId() }),
        TaskReason.consent_due,
        'OrderEditing',
        `orders/${ORDER}`
    ]
] as const;

describe('what opens a task', () => {
    it.each(OPENERS)(
        '%s opens one open review in the right jurisdiction, naming its screen',
        async (_name, emit, reason, set, work) => {
            await emit();

            const task = await onlyTask();
            expect(task.kind).toBe(TaskKind.review);
            expect(task.review?.reason).toBe(reason);
            expect(task.routeSet).toBe(set);
            expect(task.work).toBe(work);
            expect(task.status).toBe(TaskStatus.new);
            expect(task.source).toBe('system');
            expect(task.openKey).toBeDefined();
            expect(task.dueAt).toBeInstanceOf(Date);
        }
    );

    it('writes the mismatch review with the expected and received figures, and no text', async () => {
        await emitDomainEvent('payment.amount_mismatch', MISMATCH_PAYLOAD, {
            eventId: nextEventId()
        });

        const task = await onlyTask();
        expect(figuresOf(task)).toMatchObject({
            expected: { amount: '50.00', currency: 'EUR' },
            received: { amount: '45.00', currency: 'EUR' }
        });
        expect(linksOf(task)).toEqual([
            ['payment', PAYMENT],
            ['order', ORDER]
        ]);
        expect(task.subject).toBeUndefined();
        expect(task.message).toBeUndefined();
    });

    it('dates a dispute by the provider deadline', async () => {
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });
        const { dueAt: actualdueAt } = await onlyTask();
        expect(actualdueAt).toEqual(new Date(DISPUTE.evidenceDueBy!));
    });

    it('dates a consent reminder a day before agreed + 30 days, and names that day', async () => {
        await emitDomainEvent('fulfillment_order.delayed', DELAY, { eventId: nextEventId() });

        const task = await onlyTask();

        expect(task.dueAt).toEqual(new Date('2031-03-02T00:00:00.000Z'));
        expect(figuresOf(task)).toEqual({ legalDay: '2031-03-03' });
    });

    it('keeps the earlier due date when a repeat arrives', async () => {
        await emitDomainEvent('fulfillment_order.delayed', DELAY, { eventId: nextEventId() });
        const { dueAt: first } = await onlyTask();
        await emitDomainEvent(
            'fulfillment_order.delayed',
            { ...DELAY, promisedAt: '2031-06-01T00:00:00.000Z' },
            { eventId: nextEventId() }
        );

        const { dueAt: actualdueAt } = await onlyTask();

        expect(actualdueAt).toEqual(first);
    });

    it.each([
        [
            'a refusal the sweep will retry',
            'payment.refund_failed',
            { ...REFUND, failureReason: 'provider_unavailable', final: false }
        ],
        [
            'a delay shipping outside the rule, from a shop outside it',
            'fulfillment_order.delayed',
            { ...DELAY, shipCountry: 'DE' }
        ],
        [
            'a delay to a buyer told there is no date',
            'fulfillment_order.delayed',
            { ...DELAY, promisedAt: undefined }
        ],
        [
            'a dispute decided before any to-do',
            'payment.dispute_opened',
            { ...DISPUTE, status: 'won' }
        ]
    ] as const)('opens nothing for %s', async (_name, name, payload) => {
        await emitDomainEvent(name, payload as never, { eventId: nextEventId() });
        expect(await allTasks()).toHaveLength(0);
    });
});

/** The payment's disputes as the listener reads them, standing in for a stored payment. */
const standing = (open: boolean) =>
    jest.spyOn(paymentService, 'disputeStanding').mockResolvedValue({ open, currency: 'EUR' });

describe('a refund the bank’s dispute refused or took back', () => {
    const DISPUTED = [
        [
            'refused for good',
            'payment.refund_failed',
            { ...REFUND, failureReason: RefundFailureReason.disputed, final: true },
            TaskReason.refund_refused
        ],
        [
            'sent back after settling',
            'payment.refund_reversed',
            { ...REVERSAL, failureReason: RefundFailureReason.disputed },
            TaskReason.refund_reversed
        ]
    ] as const;

    it.each(DISPUTED)(
        'is left to the dispute to-do while a dispute is open: %s',
        async (_name, name, payload) => {
            standing(true);

            await emitDomainEvent(name, payload as never, { eventId: nextEventId() });

            expect(await allTasks()).toHaveLength(0);
        }
    );

    it.each(DISPUTED)(
        'opens its own review when no dispute is open, its figures naming the dispute as the cause: %s',
        async (_name, name, payload, reason) => {
            standing(false);

            await emitDomainEvent(name, payload as never, { eventId: nextEventId() });

            const task = await onlyTask();
            expect(task.review?.reason).toBe(reason);
            expect(figuresOf(task)).toMatchObject({ failureReason: 'disputed' });
        }
    );
});

describe('the delay rule follows the shop’s country', () => {
    it('counts every destination for a shop in the United States', async () => {
        setEnvironment({ NODE_LEGAL_COUNTRY: 'US' });

        await emitDomainEvent(
            'fulfillment_order.delayed',
            { ...DELAY, shipCountry: 'IT' },
            { eventId: nextEventId() }
        );

        const { review } = await onlyTask();

        expect(review?.reason).toBe(TaskReason.consent_due);
    });

    it('counts a delay with no ship-to country for a shop in the United States', async () => {
        setEnvironment({ NODE_LEGAL_COUNTRY: 'US' });

        await emitDomainEvent(
            'fulfillment_order.delayed',
            { ...DELAY, shipCountry: undefined },
            { eventId: nextEventId() }
        );

        const { review } = await onlyTask();

        expect(review?.reason).toBe(TaskReason.consent_due);
    });

    it('counts a shipment to the United States from a shop elsewhere', async () => {
        await emitDomainEvent('fulfillment_order.delayed', DELAY, { eventId: nextEventId() });

        const { review } = await onlyTask();

        expect(review?.reason).toBe(TaskReason.consent_due);
    });
});

describe('what closes a task', () => {
    it.each([
        [
            'payment.refunded',
            () =>
                emitDomainEvent('payment.refund_owed_by_hand', REFUND, { eventId: nextEventId() }),
            () => emitDomainEvent('payment.refunded', { ...REFUND, full: true })
        ],
        [
            'payment.refund_canceled',
            () =>
                emitDomainEvent(
                    'payment.refund_failed',
                    { ...REFUND, failureReason: 'declined', final: true },
                    { eventId: nextEventId() }
                ),
            () => emitDomainEvent('payment.refund_canceled', REFUND)
        ],
        [
            'a refund marked returned after the bank sent it back',
            () => emitDomainEvent('payment.refund_reversed', REVERSAL, { eventId: nextEventId() }),
            () => emitDomainEvent('payment.refunded', { ...REFUND, full: true })
        ],
        [
            'a closed dispute',
            () => emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() }),
            () => emitDomainEvent('payment.dispute_updated', { ...DISPUTE, status: 'lost' })
        ],
        [
            'tax_rate.added',
            () =>
                emitDomainEvent(
                    'order.tax_rate_missing',
                    { taxClasses: ['reduced'] },
                    { eventId: nextEventId() }
                ),
            () => emitDomainEvent('tax_rate.added', { taxClass: 'reduced' })
        ],
        [
            'order.canceled',
            () =>
                emitDomainEvent(
                    'inventory.hold_orphaned',
                    { orderId: ORDER },
                    { eventId: nextEventId() }
                ),
            () =>
                emitDomainEvent('order.canceled', {
                    orderId: ORDER,
                    refund: true,
                    cause: 'operator'
                })
        ],
        [
            'shipment.shipped (the order)',
            () =>
                emitDomainEvent(
                    'inventory.hold_orphaned',
                    { orderId: ORDER },
                    { eventId: nextEventId() }
                ),
            () =>
                emitDomainEvent('shipment.shipped', {
                    orderId: ORDER,
                    shipmentId: 's1',
                    fulfillmentOrderId: 'fo9',
                    lines: []
                })
        ],
        [
            'shipment.shipped (the delayed fulfillment order)',
            () => emitDomainEvent('fulfillment_order.delayed', DELAY, { eventId: nextEventId() }),
            () =>
                emitDomainEvent('shipment.shipped', {
                    orderId: ORDER,
                    shipmentId: 's1',
                    fulfillmentOrderId: 'fo1',
                    lines: []
                })
        ],
        [
            'fulfillment_order.canceled',
            () => emitDomainEvent('fulfillment_order.delayed', DELAY, { eventId: nextEventId() }),
            () =>
                emitDomainEvent('fulfillment_order.canceled', {
                    orderId: ORDER,
                    fulfillmentOrderId: 'fo1'
                })
        ]
    ])('%s resolves it as cleared and frees the dedup key', async (_name, open, close) => {
        await open();
        await close();

        const task = await onlyTask();
        expect(task.status).toBe(TaskStatus.resolved);
        expect(task.resolution).toBe(TaskResolution.cleared);
        expect(task.closedAt).toBeInstanceOf(Date);
        expect(task.openKey).toBeUndefined();
    });

    it('opens one task for a refund the import gave up on, however often it is announced', async () => {
        await emitDomainEvent('payment.refund_unrecorded', UNRECORDED, { eventId: nextEventId() });
        await emitDomainEvent(
            'payment.refund_unrecorded',
            { ...UNRECORDED, refundRef: 're_dashboard_2', reason: 'other_currency' },
            { eventId: nextEventId() }
        );

        const task = await onlyTask();

        expect(task.review?.reason).toBe(TaskReason.refund_unrecorded);
        expect(task.status).toBe(TaskStatus.new);
    });

    it('opens one review per return for a refund smaller than owed, with both figures', async () => {
        await emitDomainEvent('payment.return_refund_short', SHORT, { eventId: nextEventId() });
        await emitDomainEvent('payment.return_refund_short', SHORT, { eventId: nextEventId() });
        const other = new Types.ObjectId().toString();
        await emitDomainEvent(
            'payment.return_refund_short',
            { ...SHORT, returnId: other },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();

        expect(tasks.map(({ links }) => links?.[0].id).toSorted()).toEqual(
            [RETURN, other].toSorted()
        );
        const task = tasks.find(({ links }) => links?.[0].id === RETURN);
        expect(task?.links?.[0].type).toBe('return');
        expect(task && figuresOf(task)).toMatchObject({
            asked: '100.00',
            opened: '70.00',
            currency: 'EUR'
        });
    });

    it("clears a return's short-refund task when staff close the return by hand", async () => {
        await emitDomainEvent('payment.return_refund_short', SHORT, { eventId: nextEventId() });
        await emitDomainEvent(
            'payment.return_refund_short',
            { ...SHORT, returnId: ORDER },
            { eventId: nextEventId() }
        );

        await emitDomainEvent('return.closed_by_hand', { returnId: RETURN, orderId: ORDER });

        const tasks = await allTasks();
        const open = tasks.filter(({ status }) => status === TaskStatus.new);
        expect(open.map(({ links }) => links?.[0].id)).toEqual([ORDER]);
    });

    it('leaves an unrecorded refund for staff: no later event closes it', async () => {
        await emitDomainEvent('payment.refund_unrecorded', UNRECORDED, { eventId: nextEventId() });
        await emitDomainEvent('payment.refunded', { ...REFUND, full: true });

        const task = await onlyTask();

        expect(task.status).toBe(TaskStatus.new);
    });

    it('leaves a mismatch for staff: no later event closes it', async () => {
        await emitDomainEvent('payment.amount_mismatch', MISMATCH_PAYLOAD, {
            eventId: nextEventId()
        });
        await emitDomainEvent('payment.refunded', { ...REFUND, full: true });
        await emitDomainEvent('order.canceled', {
            orderId: ORDER,
            refund: true,
            cause: 'operator'
        });

        const { status: actualstatus } = await onlyTask();

        expect(actualstatus).toBe(TaskStatus.new);
    });

    it('opens one task per missing class, linked to the class', async () => {
        await emitDomainEvent(
            'order.tax_rate_missing',
            { taxClasses: ['reduced', 'standard'] },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();

        expect(tasks.map((task) => linksOf(task)?.[0]).toSorted()).toEqual([
            ['tax_class', 'reduced'],
            ['tax_class', 'standard']
        ]);
    });

    it('closes only the to-do of the class that got its rate', async () => {
        await emitDomainEvent(
            'order.tax_rate_missing',
            { taxClasses: ['reduced', 'standard'] },
            { eventId: nextEventId() }
        );

        await emitDomainEvent('tax_rate.added', { taxClass: 'reduced' });

        const tasks = await allTasks();
        const open = tasks.filter(({ status }) => status === TaskStatus.new);
        expect(open.map(({ links }) => links?.[0].id)).toEqual(['standard']);
    });

    it('opens one task when two events race', async () => {
        await Promise.all([
            emitDomainEvent(
                'inventory.hold_orphaned',
                { orderId: ORDER },
                { eventId: nextEventId() }
            ),
            emitDomainEvent(
                'inventory.hold_orphaned',
                { orderId: ORDER },
                { eventId: nextEventId() }
            )
        ]);

        const { seenCount: actualseenCount } = await onlyTask();

        expect(actualseenCount).toBe(2);
    });
});

/** A staff member who can act: the role given, an authenticator app armed. */
const staff = (role: string, email: string) =>
    createUser(
        {
            email,
            username: email.split('@', 1).join(''),
            authenticatorEnabledAt: new Date()
        },
        role
    );

/** `userId` reading the bell as `role`, in the deployment's shop. */
const bellOf = (role: string, userId: string) =>
    notificationsService
        .listVisible(
            callerInScope({ ...asRole(role, userId), tenantId: DEPLOYMENT_TENANT_ID }, 'tenant')
        )
        .then(({ items }) => items);

/** The links of the per-person staff-notice mails queued to `address`. */
const linksMailedTo = (address: string) =>
    mockEnqueueEmail.mock.calls
        .filter(
            ([envelope, template]) =>
                envelope.to === address && template === 'notifications.staff-notice'
        )
        .map((call) => (call[2] as { link: string }).link);

describe('who is told, and where the alert takes them', () => {
    it('sends a moderator who is told of a refund to the payments that need attention', async () => {
        const moderator = await staff('moderator', 'mod@example.com');
        const support = await staff('support', 'support@example.com');

        await emitDomainEvent('payment.refund_owed_by_hand', REFUND, { eventId: nextEventId() });
        await settleOutboxNudges();

        expect(linksMailedTo('mod@example.com')).toEqual([
            expect.stringMatching(/\/en\/sales\/payments\?tab=attention$/)
        ]);
        await expect(bellOf('moderator', moderator.id)).resolves.toMatchObject([
            {
                params: {
                    kind: 'review',
                    reason: 'manual_refund_owed',
                    work: 'sales/payments?tab=attention'
                }
            }
        ]);
        await expect(bellOf('support', support.id)).resolves.toEqual([]);
    });

    it('sends the warehouse to the order whose stock is missing', async () => {
        await staff('warehouse', 'warehouse@example.com');

        await emitDomainEvent(
            'inventory.hold_orphaned',
            { orderId: ORDER },
            { eventId: nextEventId() }
        );
        await settleOutboxNudges();

        expect(linksMailedTo('warehouse@example.com')).toEqual([
            expect.stringMatching(new RegExp(`/en/orders/${ORDER}$`))
        ]);
    });

    it('tells administrators alone of an amount mismatch, and sends them to the payments page', async () => {
        const moderator = await staff('moderator', 'mod@example.com');
        await staff('admin', 'admin@example.com');

        await emitDomainEvent('payment.amount_mismatch', MISMATCH_PAYLOAD, {
            eventId: nextEventId()
        });
        await settleOutboxNudges();

        expect(linksMailedTo('admin@example.com')).toEqual([
            expect.stringMatching(/\/en\/sales\/payments$/)
        ]);
        expect(linksMailedTo('mod@example.com')).toEqual([]);
        await expect(bellOf('moderator', moderator.id)).resolves.toEqual([]);
    });

    it('tells the managers and moderators who edit orders of a delay the buyer must be asked about', async () => {
        await staff('manager', 'manager@example.com');
        await staff('moderator', 'mod@example.com');

        await emitDomainEvent('fulfillment_order.delayed', DELAY, { eventId: nextEventId() });
        await settleOutboxNudges();

        for (const address of ['manager@example.com', 'mod@example.com'])
            expect(linksMailedTo(address)).toEqual([
                expect.stringMatching(new RegExp(`/en/orders/${ORDER}$`))
            ]);
    });

    it('never reaches the contact main mailbox, even with nobody to tell', async () => {
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });
        await settleOutboxNudges();

        expect(mockEnqueueEmail).not.toHaveBeenCalled();
    });
});

describe('a dispute is two reviews', () => {
    it('moves from the proof to the wait: closes `dispute_needs_proof`, opens one `dispute_awaiting_bank`', async () => {
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });

        await emitDomainEvent(
            'payment.dispute_updated',
            { ...DISPUTE, status: 'under_review' },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();
        expect(tasks.map((task) => [task.review?.reason, task.status])).toEqual([
            [TaskReason.dispute_needs_proof, TaskStatus.resolved],
            [TaskReason.dispute_awaiting_bank, TaskStatus.new]
        ]);
        expect(tasks[0].resolution).toBe(TaskResolution.cleared);
        expect(tasks[0].toJSON().outcome).toEqual({ code: 'proof_sent' });
        expect(tasks[0].notes).toHaveLength(0);
        expect(tasks[1].routeSet).toBe('PaymentRefunding');
        expect(tasks[1].work).toBe('sales/payments?tab=attention');
    });

    it('replaces the proof review when the bank moves its date, closing the old one', async () => {
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });

        await emitDomainEvent(
            'payment.dispute_updated',
            { ...DISPUTE, evidenceDueBy: '2031-01-20T00:00:00.000Z' },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();
        expect(tasks.map((task) => [task.review?.reason, task.status])).toEqual([
            [TaskReason.dispute_needs_proof, TaskStatus.resolved],
            [TaskReason.dispute_needs_proof, TaskStatus.new]
        ]);
        expect(tasks[0].toJSON().outcome).toEqual({ code: 'replaced' });
        expect(tasks[1].dueAt).toEqual(new Date('2031-01-20T00:00:00.000Z'));
    });

    it('only touches the proof review when a later report names the same date', async () => {
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });

        await emitDomainEvent('payment.dispute_updated', DISPUTE, { eventId: nextEventId() });

        const task = await onlyTask();
        expect(task.status).toBe(TaskStatus.new);
        expect(task.seenCount).toBe(2);
    });

    it('keeps the dated proof review, and its assignee, when a later report names no date', async () => {
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });
        const assigneeId = new Types.ObjectId();
        const opened = await onlyTask();
        await opened.set({ assigneeId }).save();
        const undated = { ...DISPUTE };
        delete undated.evidenceDueBy;

        await emitDomainEvent('payment.dispute_updated', undated, { eventId: nextEventId() });

        const task = await onlyTask();
        expect(task.status).toBe(TaskStatus.new);
        expect(String(task.assigneeId)).toBe(String(assigneeId));
        expect(task.dueAt).toEqual(new Date('2031-01-10T00:00:00.000Z'));
    });

    it('opens nothing twice when the same report is delivered again', async () => {
        const meta = { eventId: nextEventId() };
        const under = { ...DISPUTE, status: 'under_review' } as const;
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });
        await emitDomainEvent('payment.dispute_updated', under, meta);

        await emitDomainEvent('payment.dispute_updated', under, meta);

        expect(await reasons()).toEqual([
            TaskReason.dispute_needs_proof,
            TaskReason.dispute_awaiting_bank
        ]);
        const [, waiting] = await allTasks();
        expect(waiting.seenCount).toBe(1);
    });

    it.each(['won', 'lost', 'accepted', 'closed'] as const)(
        'closes the wait when the bank decides: %s, naming the outcome',
        async (status) => {
            await emitDomainEvent(
                'payment.dispute_opened',
                { ...DISPUTE, status: 'under_review' },
                { eventId: nextEventId() }
            );

            await emitDomainEvent('payment.dispute_updated', { ...DISPUTE, status });

            const tasks = await allTasks();
            const waiting = tasks.find(
                (task) => task.review?.reason === TaskReason.dispute_awaiting_bank
            );
            expect(waiting?.status).toBe(TaskStatus.resolved);
            expect(waiting?.toJSON().outcome).toEqual({ code: 'dispute_ended', status });
        }
    );

    it.each([
        [
            'names both currencies when payments says the bank kept money in another one',
            { disputeCurrency: 'USD', paymentCurrency: 'EUR' }
        ],
        ['names no currency when payments says the rule does not apply', undefined]
    ] as const)('closes with an outcome that %s', async (_name, other) => {
        jest.spyOn(paymentService, 'keptInOtherCurrencyOn').mockResolvedValue(other);
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });

        await emitDomainEvent('payment.dispute_updated', { ...DISPUTE, status: 'lost' });

        const [task] = await allTasks();
        expect(task.toJSON().outcome).toEqual({ code: 'dispute_ended', status: 'lost', ...other });
    });

    it('opens no waiting review when the bank decides straight from needs_response', async () => {
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });

        await emitDomainEvent('payment.dispute_updated', { ...DISPUTE, status: 'lost' });

        const tasks = await allTasks();
        expect(tasks.map((task) => [task.review?.reason, task.status])).toEqual([
            [TaskReason.dispute_needs_proof, TaskStatus.resolved]
        ]);
    });

    it('dates the wait 75 days out and never reminds before the deadline', async () => {
        await emitDomainEvent(
            'payment.dispute_opened',
            { ...DISPUTE, status: 'under_review' },
            { eventId: nextEventId() }
        );

        const { dueAt, noDueSoon } = await onlyTask();

        const days = ((dueAt?.getTime() ?? 0) - Date.now()) / 86_400_000;
        expect(days).toBeGreaterThan(74.9);
        expect(days).toBeLessThanOrEqual(75);
        expect(noDueSoon).toBe(true);
    });
});

/** The law's limit, as payments answers it. */
const limitedTo = (dueBy: Date) =>
    jest
        .spyOn(paymentService, 'refundLegalDue')
        .mockResolvedValue({ dueBy, dueRule: 'withdrawal' });

describe('when a refund review is due', () => {
    const DAY_MS = 86_400_000;

    /** Each event that owes a refund with a legal clock, and the review it opens. */
    const OWING = [
        [
            TaskReason.manual_refund_owed,
            () => emitDomainEvent('payment.refund_owed_by_hand', REFUND, { eventId: nextEventId() })
        ],
        [
            TaskReason.refund_refused,
            () =>
                emitDomainEvent(
                    'payment.refund_failed',
                    { ...REFUND, failureReason: 'declined', final: true },
                    { eventId: nextEventId() }
                )
        ],
        [
            TaskReason.refund_reversed,
            () => emitDomainEvent('payment.refund_reversed', REVERSAL, { eventId: nextEventId() })
        ]
    ] as const;

    it.each(OWING)('%s: a day before a limit the window reaches past', async (reason, owe) => {
        const legal = new Date(Date.now() + DAY_MS + 60_000);
        limitedTo(legal);

        await owe();

        const task = await onlyTask();
        expect(task.review?.reason).toBe(reason);
        expect(task.dueAt).toEqual(new Date(legal.getTime() - DAY_MS));
        expect(figuresOf(task)).toMatchObject({
            legal: { rule: 'withdrawal', day: dayInZone(legal, shopTimezone()) }
        });
    });

    it.each(OWING)('%s: at the window when the limit is far ahead', async (_reason, owe) => {
        limitedTo(new Date(Date.now() + 365 * DAY_MS));
        const before = Date.now();

        await owe();

        const { dueAt } = await onlyTask();
        const window = paymentAttentionMinutes() * 60_000;
        expect(dueAt?.getTime()).toBeGreaterThanOrEqual(before + window);
        expect(dueAt?.getTime()).toBeLessThanOrEqual(Date.now() + window);
    });

    it.each(OWING)('%s: already overdue when the limit is past', async (_reason, owe) => {
        const legal = new Date(Date.now() - DAY_MS);
        limitedTo(legal);

        await owe();

        const { dueAt } = await onlyTask();
        expect(dueAt).toEqual(new Date(legal.getTime() - DAY_MS));
    });
});

describe('a refund sent back by the bank', () => {
    const DAY_MS = 86_400_000;

    it('opens one to-do however often the same report is delivered', async () => {
        const meta = { eventId: nextEventId() };
        await emitDomainEvent('payment.refund_reversed', REVERSAL, meta);

        await emitDomainEvent('payment.refund_reversed', REVERSAL, meta);

        await expect(allTasks()).resolves.toHaveLength(1);
    });

    it('is not overdue when the law sets no deadline, however late the bank sent it back', async () => {
        await emitDomainEvent('payment.refund_reversed', REVERSAL, { eventId: nextEventId() });

        const { dueAt } = await onlyTask();

        expect((dueAt?.getTime() ?? 0) - Date.now()).toBeGreaterThan(0);
    });

    it('opens with the past legal date of a return refund reversed after day 14, and names the rule', async () => {
        const legal = new Date(Date.now() - 3 * DAY_MS);
        jest.spyOn(paymentService, 'refundLegalDue').mockResolvedValue({
            dueBy: legal,
            dueRule: 'withdrawal'
        });

        await emitDomainEvent('payment.refund_reversed', REVERSAL, { eventId: nextEventId() });

        const task = await onlyTask();
        expect(task.dueAt).toEqual(new Date(legal.getTime() - DAY_MS));
        expect(figuresOf(task)).toMatchObject({
            legal: { rule: 'withdrawal', day: dayInZone(legal, shopTimezone()) }
        });
    });

    it('carries the faulty-item rule, on a refund refused for good', async () => {
        jest.spyOn(paymentService, 'refundLegalDue').mockResolvedValue({
            dueBy: new Date(Date.now() - DAY_MS),
            dueRule: 'faulty'
        });

        await emitDomainEvent(
            'payment.refund_failed',
            { ...REFUND, failureReason: 'declined', final: true },
            { eventId: nextEventId() }
        );

        expect(figuresOf(await onlyTask())).toMatchObject({ legal: { rule: 'faulty' } });
    });

    it('says nothing of a deadline when the law sets none', async () => {
        await emitDomainEvent('payment.refund_reversed', REVERSAL, { eventId: nextEventId() });

        expect(figuresOf(await onlyTask())).not.toHaveProperty('legal');
    });

    it('opens a refund refused late as refund_refused with a date still ahead, not overdue', async () => {
        await emitDomainEvent(
            'payment.refund_failed',
            { ...REFUND, failureReason: 'declined', final: true },
            { eventId: nextEventId() }
        );

        const { review, dueAt } = await onlyTask();

        expect(review?.reason).toBe(TaskReason.refund_refused);
        expect((dueAt?.getTime() ?? 0) - Date.now()).toBeGreaterThan(0);
    });
});

/** The refund-owed-after-dispute payload the cases publish: a lost dispute, a refund refused for it. */
const OWED: DomainEventMap['payment.refund_owed_after_dispute'] = {
    paymentId: PAYMENT,
    orderId: ORDER,
    refundId: 'ref1',
    disputeId: 'dp1',
    amount: '30.00',
    currency: 'EUR',
    reversed: false,
    bankKept: true
};

describe('a dispute ended and refunds are owed again', () => {
    const DAY_MS = 86_400_000;

    it('opens the refund review on the refund, with how the dispute ended, on the payments attention tab', async () => {
        await emitDomainEvent('payment.refund_owed_after_dispute', OWED, {
            eventId: nextEventId()
        });

        const task = await onlyTask();

        expect(task).toMatchObject({
            routeSet: 'PaymentRefunding',
            work: 'sales/payments?tab=attention'
        });
        expect(task.review?.reason).toBe(TaskReason.refund_refused);
        expect(linksOf(task)?.[0]).toEqual(['refund', 'ref1']);
        expect(figuresOf(task)).toEqual({
            afterDispute: { amount: '30.00', currency: 'EUR', bankKept: true }
        });
    });

    it('opens one to-do per refund, each from its own event', async () => {
        await emitDomainEvent('payment.refund_owed_after_dispute', OWED, {
            eventId: nextEventId()
        });
        await emitDomainEvent(
            'payment.refund_owed_after_dispute',
            { ...OWED, refundId: 'ref2', reversed: true },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();

        expect(tasks.map((task) => [task.review?.reason, task.links?.[0].id])).toEqual([
            [TaskReason.refund_refused, 'ref1'],
            [TaskReason.refund_reversed, 'ref2']
        ]);
    });

    it('opens each to-do once when the outbox delivers the same events again after a crash', async () => {
        const first = { eventId: nextEventId() };
        const second = { eventId: nextEventId() };
        const other = { ...OWED, refundId: 'ref2' };
        await emitDomainEvent('payment.refund_owed_after_dispute', OWED, first);
        await emitDomainEvent('payment.refund_owed_after_dispute', other, second);

        await emitDomainEvent('payment.refund_owed_after_dispute', OWED, first);
        await emitDomainEvent('payment.refund_owed_after_dispute', other, second);

        const tasks = await allTasks();
        expect(tasks).toHaveLength(2);
        expect(tasks.map((task) => task.seenCount)).toEqual([1, 1]);
    });

    it('is due within the attention window after a loss, never already overdue', async () => {
        jest.spyOn(paymentService, 'refundLegalDue').mockResolvedValue({
            dueBy: new Date(Date.now() - 20 * DAY_MS),
            dueRule: 'withdrawal'
        });
        await emitDomainEvent('payment.refund_owed_after_dispute', OWED, {
            eventId: nextEventId()
        });

        const task = await onlyTask();

        const ahead = (task.dueAt?.getTime() ?? 0) - Date.now();
        expect(ahead).toBeGreaterThan(0);
        expect(ahead).toBeLessThanOrEqual(paymentAttentionMinutes() * 60_000);
        expect(figuresOf(task)).toMatchObject({ legal: { rule: 'withdrawal' } });
    });

    it('is due at the attention window, not the legal day, when the legal day is far ahead', async () => {
        jest.spyOn(paymentService, 'refundLegalDue').mockResolvedValue({
            dueBy: new Date(Date.now() + 365 * DAY_MS),
            dueRule: 'withdrawal'
        });
        await emitDomainEvent('payment.refund_owed_after_dispute', OWED, {
            eventId: nextEventId()
        });

        const { dueAt } = await onlyTask();

        const ahead = (dueAt?.getTime() ?? 0) - Date.now();
        expect(ahead).toBeLessThanOrEqual(paymentAttentionMinutes() * 60_000);
        expect(ahead).toBeGreaterThan(paymentAttentionMinutes() * 60_000 - 60_000);
    });

    it('is due a day before a legal limit, when that day is ahead and sooner than the window', async () => {
        const dueBy = new Date(Date.now() + DAY_MS + 60_000);
        jest.spyOn(paymentService, 'refundLegalDue').mockResolvedValue({
            dueBy,
            dueRule: 'withdrawal'
        });
        await emitDomainEvent('payment.refund_owed_after_dispute', OWED, {
            eventId: nextEventId()
        });

        const { dueAt } = await onlyTask();

        expect(dueAt).toEqual(new Date(dueBy.getTime() - DAY_MS));
    });

    it('says the bank did not keep the money after a win', async () => {
        await emitDomainEvent(
            'payment.refund_owed_after_dispute',
            { ...OWED, bankKept: false },
            { eventId: nextEventId() }
        );

        expect(figuresOf(await onlyTask())).toMatchObject({
            afterDispute: { bankKept: false }
        });
    });

    describe('after a lost dispute is won and the refund is still refused', () => {
        const FLIP = { ...OWED, bankKept: false, followsFlip: true as const };

        it('replaces the review the loss opened with the won one: closed as replaced, one open', async () => {
            const lost = { eventId: nextEventId() };
            await emitDomainEvent('payment.refund_owed_after_dispute', OWED, lost);

            await emitDomainEvent('payment.refund_owed_after_dispute', FLIP, {
                eventId: nextEventId()
            });

            const tasks = await allTasks();
            expect(tasks.map((task) => [task.review?.reason, task.status])).toEqual([
                [TaskReason.refund_refused, TaskStatus.resolved],
                [TaskReason.refund_refused, TaskStatus.new]
            ]);
            expect(tasks[0].toJSON().outcome).toEqual({ code: 'replaced' });
            expect(figuresOf(tasks[1])).toMatchObject({
                afterDispute: { bankKept: false, followsFlip: true }
            });
        });

        it('keeps the won to-do OPEN when the outbox delivers either event again', async () => {
            const lost = { eventId: nextEventId() };
            const flip = { eventId: nextEventId() };
            await emitDomainEvent('payment.refund_owed_after_dispute', OWED, lost);
            await emitDomainEvent('payment.refund_owed_after_dispute', FLIP, flip);

            await emitDomainEvent('payment.refund_owed_after_dispute', FLIP, flip);
            await emitDomainEvent('payment.refund_owed_after_dispute', OWED, lost);

            const tasks = await allTasks();
            expect(tasks.map((task) => task.status)).toEqual([TaskStatus.resolved, TaskStatus.new]);
        });

        it('just opens the won to-do when none was open, as when staff already closed the first', async () => {
            await emitDomainEvent('payment.refund_owed_after_dispute', FLIP, {
                eventId: nextEventId()
            });

            const tasks = await allTasks();

            expect(tasks.map((task) => task.status)).toEqual([TaskStatus.new]);
        });
    });

    describe('whenever a later dispute changes the outcome, whatever order they arrived in', () => {
        const WON = { ...OWED, bankKept: false };

        it('replaces a bank-kept to-do with the won one even when no flip is involved', async () => {
            await emitDomainEvent('payment.refund_owed_after_dispute', OWED, {
                eventId: nextEventId()
            });
            const won = { eventId: nextEventId() };

            await emitDomainEvent('payment.refund_owed_after_dispute', WON, won);
            await emitDomainEvent('payment.refund_owed_after_dispute', WON, won);

            const tasks = await allTasks();
            expect(tasks.map((task) => task.status)).toEqual([TaskStatus.resolved, TaskStatus.new]);
            expect(figuresOf(tasks[1])).toMatchObject({ afterDispute: { bankKept: false } });
        });

        it('replaces "refund by card" with the bank-kept to-do when a later dispute is lost', async () => {
            await emitDomainEvent('payment.refund_owed_after_dispute', WON, {
                eventId: nextEventId()
            });
            const lost = { eventId: nextEventId() };

            await emitDomainEvent('payment.refund_owed_after_dispute', OWED, lost);
            await emitDomainEvent('payment.refund_owed_after_dispute', OWED, lost);

            const tasks = await allTasks();
            expect(tasks.map((task) => task.status)).toEqual([TaskStatus.resolved, TaskStatus.new]);
            expect(figuresOf(tasks[1])).toMatchObject({ afterDispute: { bankKept: true } });
        });

        it('keeps the original review, same id, when the outcome is told again with nothing new to do', async () => {
            await emitDomainEvent('payment.refund_owed_after_dispute', OWED, {
                eventId: nextEventId()
            });
            const [original] = await allTasks();

            await emitDomainEvent(
                'payment.refund_owed_after_dispute',
                { ...OWED, followsFlip: true },
                { eventId: nextEventId() }
            );

            const tasks = await allTasks();
            expect(tasks).toHaveLength(1);
            expect(String(tasks[0]._id)).toBe(String(original._id));
            expect(tasks[0].status).toBe(TaskStatus.new);
        });
    });

    it('carries the other currency on the refund review, where staff act', async () => {
        await emitDomainEvent(
            'payment.refund_owed_after_dispute',
            { ...OWED, otherCurrency: 'USD' },
            { eventId: nextEventId() }
        );

        expect(figuresOf(await onlyTask())).toMatchObject({
            afterDispute: { otherCurrency: 'USD' }
        });
    });

    it('opens a refund_reversed to-do for a marked-returned refund a win made owed again, with no legal clock', async () => {
        const legal = jest.spyOn(paymentService, 'refundLegalDue');
        await emitDomainEvent(
            'payment.refund_owed_after_dispute',
            { ...OWED, bankKept: false, reversed: true, markedReturned: true },
            { eventId: nextEventId() }
        );

        const task = await onlyTask();

        expect(task.review?.reason).toBe(TaskReason.refund_reversed);
        expect(figuresOf(task)).toMatchObject({ afterDispute: { markedReturned: true } });
        expect(figuresOf(task)).not.toHaveProperty('legal');
        expect(legal).not.toHaveBeenCalled();
    });

    it('is closed when the refund is returned or voided, like any refund to-do', async () => {
        await emitDomainEvent('payment.refund_owed_after_dispute', OWED, {
            eventId: nextEventId()
        });

        await emitDomainEvent('payment.refund_canceled', { ...REFUND, refundId: 'ref1' });

        const { status } = await onlyTask();

        expect(status).toBe(TaskStatus.resolved);
    });
});

describe('two disputes on one payment', () => {
    it('keep a to-do each, keyed by the dispute: the first to end clears only its own', async () => {
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });
        await emitDomainEvent(
            'payment.dispute_opened',
            { ...DISPUTE, disputeId: 'dp2' },
            { eventId: nextEventId() }
        );

        await emitDomainEvent('payment.dispute_updated', { ...DISPUTE, status: 'lost' });

        const tasks = await allTasks();
        expect(tasks.map((task) => [task.links?.[0].id, task.status])).toEqual([
            ['dp1', TaskStatus.resolved],
            ['dp2', TaskStatus.new]
        ]);
        expect(tasks[0].links?.[0].type).toBe('dispute');
    });

    it('moves only the dispute whose proof was sent to the wait', async () => {
        await emitDomainEvent('payment.dispute_opened', DISPUTE, { eventId: nextEventId() });
        await emitDomainEvent(
            'payment.dispute_opened',
            { ...DISPUTE, disputeId: 'dp2' },
            { eventId: nextEventId() }
        );

        await emitDomainEvent(
            'payment.dispute_updated',
            { ...DISPUTE, status: 'under_review' },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();
        expect(tasks.map((task) => [task.review?.reason, task.links?.[0].id, task.status])).toEqual(
            [
                [TaskReason.dispute_needs_proof, 'dp1', TaskStatus.resolved],
                [TaskReason.dispute_needs_proof, 'dp2', TaskStatus.new],
                [TaskReason.dispute_awaiting_bank, 'dp1', TaskStatus.new]
            ]
        );
    });
});

/** A flagged account with its open review; returns the account and the review's id. */
const flaggedAccount = async () => {
    const user = await createUser();
    await createPurchaseHold(user.id, { flaggedAt: new Date(Date.now() - 60_000) });
    await emitDomainEvent(
        'purchase_hold.review_flagged',
        { userId: user.id },
        { eventId: nextEventId() }
    );
    const { _id } = await onlyTask();
    return { userId: user.id, taskId: String(_id) };
};

/** When the account was last flagged, as its own export shows it. */
const flaggedAtOf = (userId: string) =>
    orderService.collectPurchaseHold(userId).then((record) => record?.flaggedAt);

describe('an account the shop flagged for review', () => {
    /** The account under review: an id the system reads back as an ObjectId. */
    const FLAGGED = new Types.ObjectId().toString();

    it('opens a to-do for the staff who place holds, about the account, on purchase_hold.review_flagged', async () => {
        await emitDomainEvent(
            'purchase_hold.review_flagged',
            { userId: FLAGGED },
            { eventId: nextEventId() }
        );

        const task = await onlyTask();
        expect(task.review?.reason).toBe(TaskReason.account_review);
        expect(task).toMatchObject({
            routeSet: 'PurchaseHoldManagement',
            status: TaskStatus.new
        });
        expect(String(task.subjectId)).toBe(FLAGGED);
        expect(linksOf(task)).toEqual([['user', FLAGGED]]);
    });

    it('closes it as cleared on purchase_hold.review_cleared', async () => {
        await emitDomainEvent(
            'purchase_hold.review_flagged',
            { userId: FLAGGED },
            { eventId: nextEventId() }
        );

        await emitDomainEvent('purchase_hold.review_cleared', { userId: FLAGGED });

        const task = await onlyTask();
        expect(task.status).toBe(TaskStatus.resolved);
        expect(task.resolution).toBe(TaskResolution.cleared);
    });

    it.each([
        ['resolves', taskService.resolve],
        ['marks as spam', taskService.markSpam],
        ['deletes', taskService.removeById]
    ] as const)('clears the account’s flag when staff %s the open review', async (_name, close) => {
        const { userId, taskId } = await flaggedAccount();

        await close(taskId, callerContextAs('admin'));
        await settleOutboxNudges();

        await expect(flaggedAtOf(userId)).resolves.toBeUndefined();
    });

    it('opens a new review when the account is flagged again after a staff close', async () => {
        const { userId, taskId } = await flaggedAccount();
        await taskService.resolve(taskId, callerContextAs('admin'));
        await settleOutboxNudges();

        await emitDomainEvent(
            'purchase_hold.review_flagged',
            { userId },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();
        expect(tasks.map((task) => task.status)).toEqual([TaskStatus.resolved, TaskStatus.new]);
    });

    it('leaves a newer flag when the old close is delivered again, or the old review deleted', async () => {
        const { id: userId } = await createUser();
        await emitDomainEvent(
            'purchase_hold.review_flagged',
            { userId },
            { eventId: nextEventId() }
        );
        const { _id } = await onlyTask();
        const taskId = String(_id);
        await taskService.resolve(taskId, callerContextAs('admin'));
        await settleOutboxNudges();
        const { closedAt } = await onlyTask();
        // A flag raised after that review was closed.
        const later = new Date((closedAt?.getTime() ?? 0) + 60_000);
        await createPurchaseHold(userId, { flaggedAt: later });

        await emitDomainEvent('task.closed', {
            tenantId: DEPLOYMENT_TENANT_ID,
            taskId,
            kind: 'review',
            reason: 'account_review',
            links: [{ type: 'user', id: userId }],
            closedAt: closedAt?.toISOString() ?? '',
            resolution: 'staff'
        });
        await taskService.removeById(taskId, callerContextAs('admin'));
        await settleOutboxNudges();

        await expect(flaggedAtOf(userId)).resolves.toBe(later.toISOString());
    });

    it('leaves the flag when another review about the account is closed by staff', async () => {
        const { userId } = await flaggedAccount();
        await emitDomainEvent(
            'account.export_failed',
            { userId, exportId: new Types.ObjectId().toString() },
            { eventId: nextEventId() }
        );
        const opened = await allTasks();
        const exported = opened.find((task) => task.review?.reason === TaskReason.export_failed);

        await taskService.resolve(String(exported?._id), callerContextAs('admin'));
        await settleOutboxNudges();

        await expect(flaggedAtOf(userId)).resolves.toBeDefined();
    });
});

describe('the invoicing to-dos', () => {
    it('opens a credit-note review once for a redelivered event', async () => {
        await emitDomainEvent('invoicing.credit_note_short', CREDIT_SHORT, { eventId: 'dup-1' });
        await emitDomainEvent('invoicing.credit_note_short', CREDIT_SHORT, { eventId: 'dup-1' });

        const task = await onlyTask();
        expect(linksOf(task)).toEqual([
            ['payment', PAYMENT],
            ['order', ORDER]
        ]);
        expect(figuresOf(task)).toEqual({
            asked: '30.00',
            credited: '10.00',
            uncovered: '20.00',
            currency: 'EUR',
            overRefunded: false,
            byHandNotes: []
        });
    });

    it('replaces the open short-credit review when a later refund is short by another amount', async () => {
        await emitDomainEvent('invoicing.credit_note_short', CREDIT_SHORT, {
            eventId: nextEventId()
        });

        await emitDomainEvent(
            'invoicing.credit_note_short',
            { ...CREDIT_SHORT, refundId: 'ref2', uncovered: '5.00' },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();
        const open = tasks.filter((task) => task.status === TaskStatus.new);
        expect(open).toHaveLength(1);
        expect(figuresOf(open[0])).toMatchObject({ uncovered: '5.00' });
    });

    it('replaces the open double-credit review when the figures changed, and only touches it when not', async () => {
        await emitDomainEvent('invoicing.credited_twice', DOUBLED, { eventId: nextEventId() });
        await emitDomainEvent('invoicing.credited_twice', DOUBLED, { eventId: nextEventId() });
        expect(await allTasks()).toHaveLength(1);

        await emitDomainEvent(
            'invoicing.credited_twice',
            { ...DOUBLED, uncovered: '40.00' },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();
        const open = tasks.filter((task) => task.status === TaskStatus.new);
        expect(tasks).toHaveLength(2);
        expect(open).toHaveLength(1);
        expect(figuresOf(open[0])).toMatchObject({ uncovered: '40.00' });
    });

    it.each([
        [
            'closes both',
            'exactly the payment, nothing left',
            'exactly',
            false,
            ['cleared', 'cleared']
        ],
        ['closes only the double-credit', 'above the payment', 'above', false, ['cleared', 'new']],
        [
            'leaves open both',
            'exactly the payment, something left',
            'exactly',
            true,
            ['new', 'new']
        ],
        ['leaves open both', 'below the payment', 'no', false, ['new', 'new']]
    ] as const)(
        '%s credit reviews once the refunds are %s',
        async (_outcome, _refunds, standing, left, expected) => {
            jest.spyOn(invoicingService, 'returnedInFull').mockResolvedValue('no');
            jest.spyOn(invoicingService, 'hasCreditLeft').mockResolvedValue(false);
            await emitDomainEvent('invoicing.credited_twice', DOUBLED, { eventId: nextEventId() });
            await emitDomainEvent('invoicing.credit_note_short', CREDIT_SHORT, {
                eventId: nextEventId()
            });
            jest.spyOn(invoicingService, 'returnedInFull').mockResolvedValue(standing);
            jest.spyOn(invoicingService, 'hasCreditLeft').mockResolvedValue(left);

            await emitDomainEvent(
                'payment.refunded',
                { ...REFUND, full: false },
                { eventId: nextEventId() }
            );

            const tasks = await allTasks();
            expect(
                tasks.map((task) => (task.status === TaskStatus.new ? 'new' : task.resolution))
            ).toEqual(expected);
        }
    );

    it.each([
        ['opens no', 'exactly the payment', 'exactly', 0],
        ['opens no', 'above the payment', 'above', 0],
        ['opens a', 'below the payment', 'no', 1]
    ] as const)(
        '%s double-credit review for a late event once the refunds are %s',
        async (_outcome, _refunds, standing, expected) => {
            jest.spyOn(invoicingService, 'returnedInFull').mockResolvedValue(standing);
            jest.spyOn(invoicingService, 'hasCreditLeft').mockResolvedValue(false);

            await emitDomainEvent('invoicing.credited_twice', DOUBLED, { eventId: nextEventId() });

            expect(await allTasks()).toHaveLength(expected);
        }
    );

    it.each([
        ['exactly', 0],
        ['above', 1],
        ['no', 1]
    ] as const)(
        'for a late event, opens a short-credit review unless the refunds are exactly the payment (%s)',
        async (standing, expected) => {
            jest.spyOn(invoicingService, 'returnedInFull').mockResolvedValue(standing);
            jest.spyOn(invoicingService, 'hasCreditLeft').mockResolvedValue(false);

            await emitDomainEvent('invoicing.credit_note_short', CREDIT_SHORT, {
                eventId: nextEventId()
            });

            expect(await allTasks()).toHaveLength(expected);
        }
    );

    it('says so when the payment is also over-refunded', async () => {
        jest.spyOn(paymentService, 'isOverRefunded').mockResolvedValue(true);

        await emitDomainEvent('invoicing.credit_note_short', CREDIT_SHORT, {
            eventId: nextEventId()
        });

        expect(figuresOf(await onlyTask())).toMatchObject({ overRefunded: true });
    });

    it('carries the payment day and the day the 0 % entry started', async () => {
        await emitDomainEvent('order.line_category_unresolved', UNRESOLVED, {
            eventId: nextEventId()
        });

        expect(figuresOf(await onlyTask())).toMatchObject({
            paidOn: '2031-01-02',
            lines: [{ taxClass: 'reduced', zeroSince: '2030-12-01' }]
        });
    });

    it.each([
        ['order.line_category_unresolved', UNRESOLVED, TaskReason.tax_category_review],
        ['invoicing.stamp_outside_sdi', STAMPED, TaskReason.stamp_outside_sdi]
    ] as const)(
        'lets staff note and resolve a %s review with the existing actions',
        async (name, payload, reason) => {
            await emitDomainEvent(name, payload, { eventId: nextEventId() });
            const task = await onlyTask();
            const staff = callerContextAs('admin');

            const noted = await taskService.addNote(
                String(task._id),
                'asked the accountant',
                staff
            );
            const resolved = await taskService.resolve(String(task._id), staff);

            expect(task.review?.reason).toBe(reason);
            expect(noted.success).toBe(true);
            expect(resolved.success).toBe(true);
            const closed = await onlyTask();
            expect(closed.status).toBe(TaskStatus.resolved);
        }
    );

    it('opens one to-do per stamped document, and none twice for a redelivered event', async () => {
        await emitDomainEvent('invoicing.stamp_outside_sdi', STAMPED, { eventId: 'dup-2' });
        await emitDomainEvent('invoicing.stamp_outside_sdi', STAMPED, { eventId: 'dup-2' });

        const task = await onlyTask();
        expect(task.review?.reason).toBe(TaskReason.stamp_outside_sdi);
    });

    it('replaces the open reissue review when the invoice is reissued again, naming the new one', async () => {
        await emitDomainEvent('invoicing.invoice_reissued_adjusted', REISSUED, {
            eventId: nextEventId()
        });
        await emitDomainEvent(
            'invoicing.invoice_reissued_adjusted',
            { ...REISSUED, number: '2031-000099' },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();
        const open = tasks.filter((task) => task.status === TaskStatus.new);
        expect(open).toHaveLength(1);
        expect(figuresOf(open[0])).toMatchObject({ number: '2031-000099' });
    });

    it('replaces the open refusal when the same line is refused again, listing only the notes still there', async () => {
        await emitDomainEvent('invoicing.line_category_blocked', BLOCKED, {
            eventId: nextEventId()
        });
        await emitDomainEvent(
            'invoicing.line_category_blocked',
            {
                ...BLOCKED,
                notes: [{ ...BLOCKED.notes[0], id: 'other', number: 'CN-9', amount: '5.00' }]
            },
            { eventId: nextEventId() }
        );

        const [first, second] = await allTasks();
        expect(first.status).toBe(TaskStatus.resolved);
        expect(first.outcome).toEqual({ code: 'replaced' });
        expect(second.status).toBe(TaskStatus.new);
        expect(figuresOf(second)).toMatchObject({ notes: [{ number: 'CN-9' }] });
    });

    it('opens a review of its own for another line of the order, leaving the first open', async () => {
        const otherProduct = new Types.ObjectId().toString();
        await emitDomainEvent('invoicing.line_category_blocked', BLOCKED, {
            eventId: nextEventId()
        });
        await emitDomainEvent(
            'invoicing.line_category_blocked',
            { ...BLOCKED, productId: otherProduct, title: 'Mug' },
            { eventId: nextEventId() }
        );

        const tasks = await allTasks();
        expect(tasks.map((task) => task.status)).toEqual([TaskStatus.new, TaskStatus.new]);
        expect(tasks.map((task) => linksOf(task))).toEqual([
            [
                ['order', ORDER],
                ['product', BLOCKED.productId]
            ],
            [
                ['order', ORDER],
                ['product', otherProduct]
            ]
        ]);
    });

    it('leaves the tax-category review open when the invoice is reissued, and opens a reissue review beside it', async () => {
        await emitDomainEvent('order.line_category_unresolved', UNRESOLVED, {
            eventId: nextEventId()
        });
        await emitDomainEvent('invoicing.invoice_reissued_adjusted', REISSUED, {
            eventId: nextEventId()
        });

        const tasks = await allTasks();
        const open = tasks.filter((task) => task.status === TaskStatus.new);

        expect(open.map((task) => task.review?.reason).toSorted()).toEqual(
            [TaskReason.invoice_reissue_review, TaskReason.tax_category_review].toSorted()
        );
    });

    it('opens one pause to-do however many checkouts are refused', async () => {
        for (const eventId of ['p1', 'p2', 'p3'])
            await emitDomainEvent(
                'cart.digital_cross_border_paused',
                { year: 2031, reason: 'stop_mark' },
                { eventId }
            );

        expect(await allTasks()).toHaveLength(1);
    });

    it('keeps a short credit note and a cancel with no refund as two reviews on one order', async () => {
        jest.spyOn(invoicingService, 'hasCreditLeft').mockResolvedValue(true);
        await emitDomainEvent('invoicing.credit_note_short', CREDIT_SHORT, {
            eventId: nextEventId()
        });

        await emitDomainEvent(
            'order.canceled',
            { ...CANCELED, cause: 'operator', refund: false },
            { eventId: nextEventId() }
        );

        expect(await reasons()).toEqual([
            TaskReason.credit_note_short,
            TaskReason.canceled_without_refund
        ]);
    });

    it.each([
        ['an operator cancel with no refund, the invoice standing', 'operator', false, true, 1],
        ['an operator cancel with a refund', 'operator', true, true, 0],
        ['an operator cancel with nothing left to credit', 'operator', false, false, 0],
        ['a cancel by loss', 'lost', false, true, 0]
    ] as const)('%s: %i reviews', async (_name, cause, refund, left, expected) => {
        jest.spyOn(invoicingService, 'hasCreditLeft').mockResolvedValue(left);

        await emitDomainEvent(
            'order.canceled',
            { ...CANCELED, cause, refund },
            { eventId: nextEventId() }
        );

        const everyTask = await allTasks();
        const reviews = everyTask.filter(
            (task) => task.review?.reason === TaskReason.canceled_without_refund
        );
        expect(reviews).toHaveLength(expected);
    });
});
