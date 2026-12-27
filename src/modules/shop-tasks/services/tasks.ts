/**
 * @module
 * The shop's to-dos: a payment, stock or delivery event opens (or touches) one task per
 * situation, and the event that ends it clears the task. The tasks engine does the writing and the
 * dedup (`taskService.openSystemTask` / `clearSystemTasks`); this file only says which event is
 * which situation, and which staff screen does the work.
 *
 * @see docs/modules/shop-tasks.md#the-shop-s-to-dos
 */

import { RefundFailureReason, TaskLinkType, TaskReason } from '@types';
import type { TaskLegalDeadline, TaskOutcome } from '@types';
import { logger } from '@infrastructure/adapters/logger';
import { fillPath, linkTemplate, ownLinkRows } from '@infrastructure/http/frontend-link';
import type { DomainEventMap, DomainEventMeta } from '@kernel/events';
import { paymentAttentionMinutes, paymentService, type RefundDue } from '@modules/payments';
import { shopCountry, shopTimezone } from '@modules/shop';
import { taskService } from '@modules/tasks';
import { invoicingService } from '@modules/invoicing';
import {
    accountReviewOpening,
    canceledWithoutRefundOpening,
    creditedTwiceOpening,
    creditNoteShortOpening,
    digitalCountryUnverifiedOpening,
    digitalNearPauseOpening,
    digitalPausedOpening,
    einvoiceRejectedOpening,
    invoiceReissueReviewOpening,
    lineCategoryBlockedOpening,
    stampOutsideSdiOpening,
    taxCategoryReviewOpening,
    amountMismatchOpening,
    consentDueOpening,
    refundAfterDisputeDueAt,
    refundDueAt,
    disputeAwaitingBankOpening,
    disputeNeedsProofOpening,
    paidWithoutHoldOpening,
    refundOwedOpening,
    refundUnrecordedOpening,
    returnRefundShortOpening,
    taxRateMissingOpening,
    refundRefusedOpening,
    refundReversedOpening,
    refundOwedAfterDisputeOpening,
    type ShopOpening
} from '../domain/openings';
import { MINUTE_MS, dayInZone } from '@domain-primitives/time';
import { closePurchaseHoldReview } from '@modules/orders/friends/shop-tasks';
import { PAGES } from '../staff-routing';

/** The order link row, which `orders` owns: the to-do's `work` is the order's staff screen. */
const ORDER_LINK = ownLinkRows('links', { order: linkTemplate });

/** The payments page, on the tab of what needs a person. */
const PAYMENTS_ATTENTION_WORK = `${PAGES.salesPayments}?tab=attention`;

/** The held-accounts list: where a flagged account is reviewed and a hold placed or lifted. */
const HELD_ACCOUNTS_WORK = PAGES.heldAccounts;

/** The to-do's `work` link: the order's staff screen, filled with its id. */
const orderWork = (orderId: string): string => fillPath(ORDER_LINK.order, { id: orderId });

/**
 * When a payment situation without a legal clock is overdue: the payments page's own threshold.
 *
 * @param now - the clock
 */
const attentionDueAt = (now: Date): Date =>
    new Date(now.getTime() + paymentAttentionMinutes() * MINUTE_MS);

/**
 * Hand an opening to the tasks engine together with the screen that does its work.
 *
 * @param opening - the situation
 * @param work - the staff screen, see `SystemOpening.work` in `tasks`
 * @param meta - the event's delivery facts; its `eventId` makes a redelivery a no-op
 * @param options - `replaceOpen` when the open to-do of this situation may be out of date
 */
const open = (
    opening: ShopOpening,
    work: string,
    meta: DomainEventMeta,
    options?: Parameters<typeof taskService.openSystemTask>[2]
): Promise<void> => taskService.openSystemTask({ ...opening, work }, meta, options);

/**
 * Log a handler's failure and let the outbox redeliver: a missed open is a lost task, so the
 * error propagates after it is logged.
 *
 * @param name - the event, for the log
 * @param work - the handler's work
 */
const guarded = (name: string, work: () => Promise<void>): Promise<void> =>
    work().catch((error: unknown) => {
        logger.error({ message: `shop-tasks: could not handle ${name}`, error });
        throw error;
    });

/**
 * Whether the refunds have returned the whole payment and left nothing invoiced: below it, or with
 * something still to credit, a credit-note review stands. `invoicing` owns both facts.
 *
 * @param orderId - whose refunds and invoice are asked about
 */
const returnedInFull = (orderId: string) =>
    invoicingService
        .hasCreditLeft(orderId)
        .then((left) => (left ? 'no' : invoicingService.returnedInFull(orderId)));

/**
 * The legal deadline as a review states it: the rule, and the day on the shop's calendar.
 * @param due - the refund's stamped deadline, when the law sets one
 */
const legalDeadlineOf = (due: RefundDue | undefined): TaskLegalDeadline | undefined =>
    due && { rule: due.dueRule, day: dayInZone(due.dueBy, shopTimezone()) };

/**
 * Whether an open dispute's own to-do already carries a refund the provider refused or took back
 * as `disputed`. With no dispute open there is no such to-do, so the refund needs its own.
 *
 * @param payload - the refund event
 */
const disputeTaskCarries = (payload: {
    paymentId: string;
    failureReason: RefundFailureReason;
}): Promise<boolean> =>
    payload.failureReason === RefundFailureReason.disputed
        ? paymentService
              .disputeStanding(payload.paymentId)
              .then((standing) => standing?.open === true)
        : Promise.resolve(false);

/**
 * How a dispute's review closes. When the bank kept money in another currency than the payment's,
 * in this dispute or another on the payment, the app never subtracted it, so the outcome names both
 * currencies and staff check the amount; payments owns that rule.
 *
 * @param payload - the dispute as the provider last reported it
 */
const disputeEndedOutcome = (
    payload: DomainEventMap['payment.dispute_opened']
): Promise<TaskOutcome> =>
    paymentService.keptInOtherCurrencyOn(payload.paymentId).then((other) => ({
        code: 'dispute_ended',
        status: payload.status,
        ...(other
            ? { disputeCurrency: other.disputeCurrency, paymentCurrency: other.paymentCurrency }
            : {})
    }));

/** The task handlers `module.ts` subscribes; each takes the event payload, most also its `meta`. */
export const shopTasks = {
    /** `payment.refund_owed_by_hand`: money to send outside the app. */
    onRefundOwedByHand: (
        payload: DomainEventMap['payment.refund_owed_by_hand'],
        meta: DomainEventMeta
    ) =>
        guarded('payment.refund_owed_by_hand', () =>
            paymentService
                .refundLegalDue(payload.paymentId, payload.refundId)
                .then((due) =>
                    open(
                        refundOwedOpening(
                            payload,
                            refundDueAt(due?.dueBy, attentionDueAt(new Date())),
                            legalDeadlineOf(due)
                        ),
                        PAYMENTS_ATTENTION_WORK,
                        meta
                    )
                )
        ),

    /**
     * `payment.refund_failed`: only a refusal that ends the retrying is work for a person.
     * A `disputed` one is left to the dispute task while a dispute is open; with none open
     * (nothing on file, or all decided) no such task exists, so the refusal opens its own.
     */
    onRefundFailed: (payload: DomainEventMap['payment.refund_failed'], meta: DomainEventMeta) =>
        guarded('payment.refund_failed', () =>
            payload.final
                ? disputeTaskCarries(payload).then((carried) =>
                      carried
                          ? undefined
                          : paymentService
                                .refundLegalDue(payload.paymentId, payload.refundId)
                                .then((due) =>
                                    open(
                                        refundRefusedOpening(
                                            payload,
                                            refundDueAt(due?.dueBy, attentionDueAt(new Date())),
                                            legalDeadlineOf(due)
                                        ),
                                        PAYMENTS_ATTENTION_WORK,
                                        meta
                                    )
                                )
                  )
                : Promise.resolve()
        ),

    /**
     * `payment.refund_reversed`: a settled refund came back from the bank, so the money is owed
     * again. A `disputed` one is left to the dispute to-do while a dispute is open; with none open
     * it opens its own. Due by {@link refundDueAt}: a past date is truthful, and the refund's
     * creation never counts.
     */
    onRefundReversed: (payload: DomainEventMap['payment.refund_reversed'], meta: DomainEventMeta) =>
        guarded('payment.refund_reversed', () =>
            disputeTaskCarries(payload).then((carried) =>
                carried
                    ? undefined
                    : paymentService
                          .refundLegalDue(payload.paymentId, payload.refundId)
                          .then((due) =>
                              open(
                                  refundReversedOpening(
                                      payload,
                                      refundDueAt(due?.dueBy, attentionDueAt(new Date())),
                                      legalDeadlineOf(due)
                                  ),
                                  PAYMENTS_ATTENTION_WORK,
                                  meta
                              )
                          )
            )
        ),

    /** The refund no longer owes anything: `payment.refund_canceled`, and `payment.refunded` below. */
    onRefundClosed: (payload: { refundId: string }) =>
        guarded('refund closed', () =>
            taskService.clearSystemTasks(
                [
                    TaskReason.manual_refund_owed,
                    TaskReason.refund_refused,
                    TaskReason.refund_reversed
                ],
                { type: TaskLinkType.refund, id: payload.refundId }
            )
        ),

    /**
     * `payment.refunded`: closes the refund's own reviews, then, for the refund that brings the
     * refunds to the whole payment, the credit-note reviews. Past the payment, the extra money is
     * real, so a short one stays. `invoicing` subscribes first, so the refund's note is written.
     */
    onRefundSettled: (payload: DomainEventMap['payment.refunded']): Promise<void> =>
        shopTasks
            .onRefundClosed(payload)
            .then(() =>
                guarded('payment.refunded', () =>
                    returnedInFull(payload.orderId).then((standing) =>
                        standing === 'no'
                            ? undefined
                            : taskService.clearSystemTasks(
                                  standing === 'exactly'
                                      ? [TaskReason.credited_twice, TaskReason.credit_note_short]
                                      : [TaskReason.credited_twice],
                                  { type: TaskLinkType.order, id: payload.orderId }
                              )
                    )
                )
            ),

    /** `payment.amount_mismatch`: staff close it themselves once they know why. */
    onAmountMismatch: (payload: DomainEventMap['payment.amount_mismatch'], meta: DomainEventMeta) =>
        guarded('payment.amount_mismatch', () =>
            open(
                amountMismatchOpening(payload, attentionDueAt(new Date())),
                PAGES.salesPayments,
                meta
            )
        ),

    /**
     * `payment.refund_unrecorded`: staff close it themselves, after "Re-sync refunds" or, for
     * another currency, once the refund is in their books. Nothing closes it by event: the import
     * announces `payment.refunded`, but that names the new record, which this to-do does not link to.
     */
    onRefundUnrecorded: (
        payload: DomainEventMap['payment.refund_unrecorded'],
        meta: DomainEventMeta
    ) =>
        guarded('payment.refund_unrecorded', () =>
            open(
                refundUnrecordedOpening(payload, attentionDueAt(new Date())),
                PAYMENTS_ATTENTION_WORK,
                meta
            )
        ),

    /**
     * `payment.return_refund_short`: a return asked for more than its payment could give. Staff
     * check whether the buyer is owed the rest; a hand close of the return clears it
     * (`return.closed_by_hand`), else they close it themselves. One open to-do per return, so it
     * keeps the figures it was opened with.
     */
    onReturnRefundShort: (
        payload: DomainEventMap['payment.return_refund_short'],
        meta: DomainEventMeta
    ) =>
        guarded('payment.return_refund_short', () =>
            open(
                returnRefundShortOpening(payload, attentionDueAt(new Date())),
                fillPath(PAGES.return, { id: payload.returnId }),
                meta
            )
        ),

    /** `return.closed_by_hand`: staff checked the money, so the to-do that asked for it is done. */
    onReturnClosedByHand: (payload: { returnId: string }) =>
        guarded('return.closed_by_hand', () =>
            taskService.clearSystemTasks([TaskReason.return_refund_short], {
                type: TaskLinkType.return,
                id: payload.returnId
            })
        ),

    /**
     * `payment.dispute_opened` and `payment.dispute_updated`: one review per stage. While the shop
     * owes proof there is a `dispute_needs_proof`; once the proof is sent the bank decides and it
     * becomes a `dispute_awaiting_bank`; a decision closes whichever is open, naming the outcome.
     */
    onDispute: (payload: DomainEventMap['payment.dispute_opened'], meta: DomainEventMeta) =>
        guarded('payment dispute', () => {
            const link = { type: TaskLinkType.dispute, id: payload.disputeId };
            if (payload.status === 'needs_response')
                // The bank may move the date for the proof: the review with the old one is replaced.
                // A report without a date says nothing about it, so the dated review stays.
                return open(
                    disputeNeedsProofOpening(payload, attentionDueAt(new Date())),
                    PAYMENTS_ATTENTION_WORK,
                    meta,
                    payload.evidenceDueBy ? { replaceOpen: true } : undefined
                );
            if (payload.status === 'under_review')
                return taskService
                    .clearSystemTasks([TaskReason.dispute_needs_proof], link, {
                        code: 'proof_sent'
                    })
                    .then(() =>
                        open(
                            disputeAwaitingBankOpening(payload, new Date()),
                            PAYMENTS_ATTENTION_WORK,
                            meta
                        )
                    );
            return disputeEndedOutcome(payload).then((outcome) =>
                taskService.clearSystemTasks(
                    [TaskReason.dispute_needs_proof, TaskReason.dispute_awaiting_bank],
                    link,
                    outcome
                )
            );
        }),

    /**
     * `payment.refund_owed_after_dispute`: a dispute ended and a refund it had refused is owed
     * again. One event per refund, so one to-do per refund; payments already decided which refunds
     * and how the dispute ended, this only records it. An earlier review for the refund may be out of
     * date (a dispute on the payment changed outcome since): it is replaced when the figures differ,
     * and left alone when they are the same.
     */
    onRefundOwedAfterDispute: (
        payload: DomainEventMap['payment.refund_owed_after_dispute'],
        meta: DomainEventMeta
    ) =>
        guarded('payment.refund_owed_after_dispute', () =>
            // A refund already marked returned has no legal clock left to name.
            (payload.markedReturned
                ? Promise.resolve(undefined)
                : paymentService.refundLegalDue(payload.paymentId, payload.refundId)
            ).then((due) => {
                const now = new Date();
                return open(
                    refundOwedAfterDisputeOpening(
                        payload,
                        refundAfterDisputeDueAt(due?.dueBy, attentionDueAt(now), now),
                        legalDeadlineOf(due)
                    ),
                    PAYMENTS_ATTENTION_WORK,
                    meta,
                    // A refund marked returned has no earlier review to replace.
                    payload.markedReturned ? undefined : { replaceOpen: true }
                );
            })
        ),

    /** `purchase_hold.review_flagged`: an account to look at. */
    onReviewFlagged: (
        payload: DomainEventMap['purchase_hold.review_flagged'],
        meta: DomainEventMeta
    ) =>
        guarded('purchase_hold.review_flagged', () =>
            open(accountReviewOpening(payload.userId, new Date()), HELD_ACCOUNTS_WORK, meta)
        ),

    /** `purchase_hold.review_cleared`: staff acted on the flag. */
    onReviewCleared: (payload: DomainEventMap['purchase_hold.review_cleared']) =>
        guarded('purchase_hold.review_cleared', () =>
            taskService.clearSystemTasks([TaskReason.account_review], {
                type: TaskLinkType.user,
                id: payload.userId
            })
        ),

    /**
     * `task.closed`: staff closing an account review by hand is the review done, so the account's
     * flag goes, or a later problem could never flag it again.
     */
    onTaskClosed: (payload: DomainEventMap['task.closed']) =>
        guarded('task.closed', () => {
            const userId = payload.links?.find(({ type }) => type === TaskLinkType.user)?.id;
            return payload.reason === TaskReason.account_review && userId
                ? closePurchaseHoldReview(userId, new Date(payload.closedAt))
                : Promise.resolve();
        }),

    /** `inventory.hold_orphaned`: paid, nothing set aside. */
    onHoldOrphaned: (payload: DomainEventMap['inventory.hold_orphaned'], meta: DomainEventMeta) =>
        guarded('inventory.hold_orphaned', () =>
            open(
                paidWithoutHoldOpening(payload.orderId, new Date()),
                orderWork(payload.orderId),
                meta
            )
        ),

    /** `order.tax_rate_missing`: a sale was refused for want of a rate; one to-do per class. */
    onTaxRateMissing: (payload: DomainEventMap['order.tax_rate_missing'], meta: DomainEventMeta) =>
        guarded('order.tax_rate_missing', () =>
            Promise.all(
                payload.taxClasses.map((taxClass) =>
                    open(taxRateMissingOpening(taxClass, new Date()), PAGES.taxRules, meta)
                )
            ).then(() => undefined)
        ),

    /** `tax_rate.added`: the class has a rate to charge, so its sales are no longer blocked. */
    onTaxRateAdded: (payload: DomainEventMap['tax_rate.added']) =>
        guarded('tax_rate.added', () =>
            taskService.clearSystemTasks([TaskReason.tax_rate_missing], {
                type: TaskLinkType.tax_class,
                id: payload.taxClass
            })
        ),

    /**
     * `order.canceled`: nothing is owed stock for a canceled order. An operator's cancel with no
     * refund while the invoice still stands opens a credit-note review; a cancel by loss never does.
     */
    onOrderCanceled: (payload: DomainEventMap['order.canceled'], meta: DomainEventMeta) =>
        guarded('order.canceled', () =>
            taskService
                .clearSystemTasks([TaskReason.paid_without_hold], {
                    type: TaskLinkType.order,
                    id: payload.orderId
                })
                .then(() =>
                    payload.cause === 'operator' && !payload.refund
                        ? invoicingService.hasCreditLeft(payload.orderId)
                        : false
                )
                .then((left) =>
                    left
                        ? open(
                              canceledWithoutRefundOpening(payload.orderId, new Date()),
                              orderWork(payload.orderId),
                              meta
                          )
                        : undefined
                )
        ),

    /**
     * `invoicing.credit_note_short`: a refund asked for more than the invoice had left. A later
     * short refund replaces the open review. An earlier refund's event can arrive after the one
     * that completed the payment, so it opens nothing then.
     */
    onCreditNoteShort: (
        payload: DomainEventMap['invoicing.credit_note_short'],
        meta: DomainEventMeta
    ) =>
        guarded('invoicing.credit_note_short', () =>
            returnedInFull(payload.orderId).then((standing) =>
                standing === 'exactly'
                    ? undefined
                    : paymentService
                          .isOverRefunded(payload.paymentId)
                          .then((overRefunded) =>
                              open(
                                  creditNoteShortOpening({ ...payload, overRefunded }, new Date()),
                                  orderWork(payload.orderId),
                                  meta,
                                  { replaceOpen: true }
                              )
                          )
            )
        ),

    /**
     * `invoicing.credited_twice`: a refund's note may repeat one issued by hand. Asked again for the
     * same reason as above: with the whole payment back there is nothing to check.
     */
    onCreditedTwice: (payload: DomainEventMap['invoicing.credited_twice'], meta: DomainEventMeta) =>
        guarded('invoicing.credited_twice', () =>
            returnedInFull(payload.orderId).then((standing) =>
                standing === 'no'
                    ? open(
                          creditedTwiceOpening(payload, new Date()),
                          orderWork(payload.orderId),
                          meta,
                          { replaceOpen: true }
                      )
                    : undefined
            )
        ),

    /** `invoicing.einvoice_rejected`: the network refused an invoice. */
    onEinvoiceRejected: (
        payload: DomainEventMap['invoicing.einvoice_rejected'],
        meta: DomainEventMeta
    ) =>
        guarded('invoicing.einvoice_rejected', () =>
            open(einvoiceRejectedOpening(payload, new Date()), orderWork(payload.orderId), meta)
        ),

    /** `cart.digital_cross_border_paused`: checkout refused a digital sale to another EU country. */
    onDigitalPaused: (
        payload: DomainEventMap['cart.digital_cross_border_paused'],
        meta: DomainEventMeta
    ) =>
        guarded('cart.digital_cross_border_paused', () =>
            open(digitalPausedOpening(payload, new Date()), PAGES.invoicingSettings, meta)
        ),

    /** `invoicing.digital_cross_border_near_pause`: this year's count is near the stop mark. */
    onDigitalNearPause: (
        payload: DomainEventMap['invoicing.digital_cross_border_near_pause'],
        meta: DomainEventMeta
    ) =>
        guarded('invoicing.digital_cross_border_near_pause', () =>
            open(digitalNearPauseOpening(payload, new Date()), PAGES.invoicingSettings, meta)
        ),

    /** `payment.digital_country_unverified`: digital goods paid with no card country to check. */
    onDigitalCountryUnverified: (
        payload: DomainEventMap['payment.digital_country_unverified'],
        meta: DomainEventMeta
    ) =>
        guarded('payment.digital_country_unverified', () =>
            open(
                digitalCountryUnverifiedOpening(payload.orderId, new Date()),
                orderWork(payload.orderId),
                meta
            )
        ),

    /**
     * `invoicing.invoice_reissued_adjusted`: a reissue carries adjustment lines. A later reissue
     * replaces the open to-do, so it never names a cancelled invoice.
     */
    onInvoiceReissuedAdjusted: (
        payload: DomainEventMap['invoicing.invoice_reissued_adjusted'],
        meta: DomainEventMeta
    ) =>
        guarded('invoicing.invoice_reissued_adjusted', () =>
            open(
                invoiceReissueReviewOpening(payload, new Date()),
                orderWork(payload.orderId),
                meta,
                { replaceOpen: true }
            )
        ),

    /**
     * `invoicing.line_category_blocked`: a category fix was refused. A later refusal of the same line
     * replaces the open review, so it never lists notes staff have since reversed.
     */
    onLineCategoryBlocked: (
        payload: DomainEventMap['invoicing.line_category_blocked'],
        meta: DomainEventMeta
    ) =>
        guarded('invoicing.line_category_blocked', () =>
            open(
                lineCategoryBlockedOpening(payload, new Date()),
                orderWork(payload.orderId),
                meta,
                { replaceOpen: true }
            )
        ),

    /** `order.line_category_unresolved`: lines kept a taxed rate after their class dropped to 0 %. */
    onLineCategoryUnresolved: (
        payload: DomainEventMap['order.line_category_unresolved'],
        meta: DomainEventMeta
    ) =>
        guarded('order.line_category_unresolved', () =>
            open(taxCategoryReviewOpening(payload, new Date()), orderWork(payload.orderId), meta)
        ),

    /** `invoicing.stamp_outside_sdi`: a stamp that did not go through SdI. */
    onStampOutsideSdi: (
        payload: DomainEventMap['invoicing.stamp_outside_sdi'],
        meta: DomainEventMeta
    ) =>
        guarded('invoicing.stamp_outside_sdi', () =>
            open(stampOutsideSdiOpening(payload, new Date()), orderWork(payload.orderId), meta)
        ),

    /** `shipment.shipped`: the goods left, so the order has stock and the delay is over. */
    onShipped: (payload: { orderId: string; fulfillmentOrderId: string }) =>
        guarded('shipment.shipped', () =>
            taskService
                .clearSystemTasks([TaskReason.paid_without_hold], {
                    type: TaskLinkType.order,
                    id: payload.orderId
                })
                .then(() =>
                    taskService.clearSystemTasks([TaskReason.consent_due], {
                        type: TaskLinkType.fulfillment_order,
                        id: payload.fulfillmentOrderId
                    })
                )
        ),

    /** `fulfillment_order.canceled`: the buyer is out of the delay. */
    onFulfillmentOrderCanceled: (payload: { fulfillmentOrderId: string }) =>
        guarded('fulfillment_order.canceled', () =>
            taskService.clearSystemTasks([TaskReason.consent_due], {
                type: TaskLinkType.fulfillment_order,
                id: payload.fulfillmentOrderId
            })
        ),

    /** The task half of `fulfillment_order.delayed`: a delay that may owe the buyer a question. */
    onDelayed: (payload: DomainEventMap['fulfillment_order.delayed'], meta: DomainEventMeta) =>
        guarded('fulfillment_order.delayed', () => {
            const opening = consentDueOpening(payload, shopCountry(), shopTimezone());
            return opening ? open(opening, orderWork(payload.orderId), meta) : Promise.resolve();
        })
};
