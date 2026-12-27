/**
 * @module
 * What each shop situation opens, as pure data: a review's reason and figures, the records it is
 * about, the set that works it and the date it is due. A payment, stock or delivery event goes in;
 * a review's first facts come out ({@link ShopOpening}). The dedup key and the write are `tasks`'
 * business; the words are the client's, from the reason and figures. No name or address is ever a
 * figure.
 */

import { RefundFailureReason, TaskKind, TaskLinkType, TaskReason } from '@types';
import type {
    DisputeKind,
    DisputeReason,
    TaskAmountMismatchParams,
    TaskCreditedTwiceParams,
    TaskCreditNoteShortParams,
    TaskLegalDeadline,
    TaskLineCategoryBlockedParams,
    TaskLink,
    TaskReview
} from '@types';
import type { PermissionSetName } from '@api/permission-vocabulary';
import { DAY_MS, HOUR_MS, dayInZone } from '@domain-primitives/time';

/**
 * The first facts of a shop review: `tasks`' `SystemOpening` without `work`.
 * Declared here, structurally, because a domain file may not import a sibling module. The
 * service adds the staff screen and hands the result to `tasks`, where the compiler checks the match.
 */
export interface ShopOpening {
    /** Every system task is a review. */
    kind: typeof TaskKind.review;
    /** Why it was opened, with that reason's figures. */
    review: TaskReview;
    /** The permission set that works it; its holders are who hear of it. */
    routeSet: PermissionSetName;
    /** The records it is about, the one it is opened for first. */
    links: TaskLink[];
    /** The account it is about, when there is one: the export and erasure follow it. */
    subjectId?: string;
    /** When it is overdue. */
    dueAt: Date;
    /** Set for a wait on someone else: no "due soon" reminder, see `SystemOpening`. */
    noDueSoon?: true;
}

/** The link to an order, which most reviews name. */
const order = (id: string): TaskLink => ({ type: TaskLinkType.order, id });

/** How long a person has to look at an account flagged for review. */
const REVIEW_WINDOW_MS = 72 * HOUR_MS;

/** How long a paid order without stock set aside may wait: the customer is already owed goods. */
const ORPHAN_WINDOW_MS = 4 * HOUR_MS;

/** How long a class may stay unsellable: every sale of it is refused until a rate is added. */
const TAX_RATE_WINDOW_MS = 4 * HOUR_MS;

/** How long a bank may take to decide a dispute: the card networks' usual outer limit, 75 days. */
const AWAITING_BANK_MS = 75 * DAY_MS;

/** FTC 16 CFR 435.2: a seller may delay up to 30 days past the promised date without consent. */
const FTC_GRACE_MS = 30 * DAY_MS;

/** The United States and its territories: where 16 CFR 435 binds a seller (the country codes of 16 CFR 435.1). */
export const FTC_JURISDICTIONS = ['US', 'PR', 'GU', 'VI', 'AS', 'MP'] as const;

/**
 * When a duty the shop owes by law is due: a day before the limit, so staff are not late on the
 * day they are told.
 *
 * @param limit - the last instant the law allows
 */
const dayBefore = (limit: Date): Date => new Date(limit.getTime() - DAY_MS);

/**
 * When a refund review is due: a day before the law's limit or the payments page's threshold,
 * whichever comes first; with no legal limit, the threshold. A limit already past is past due.
 * The answers both backends give are in `../cases/refund-due.cases.yaml`.
 *
 * @param legalDueBy - the refund's stamped legal limit, when the law sets one
 * @param attentionAt - now plus the payments threshold
 */
export const refundDueAt = (legalDueBy: Date | undefined, attentionAt: Date): Date => {
    if (!legalDueBy) return attentionAt;
    const legal = dayBefore(legalDueBy);
    return legal < attentionAt ? legal : attentionAt;
};

/**
 * The same, for a refund a dispute had held back: never already past, since the wait was the
 * dispute's, not staff's. With the day before gone, it is due at the limit while that is still
 * ahead and sooner than the threshold, never after it; else at the threshold.
 *
 * @param legalDueBy - the refund's stamped legal limit, when the law sets one
 * @param attentionAt - now plus the payments threshold
 * @param now - the clock
 */
export const refundAfterDisputeDueAt = (
    legalDueBy: Date | undefined,
    attentionAt: Date,
    now: Date
): Date => {
    const dueAt = refundDueAt(legalDueBy, attentionAt);
    if (dueAt > now) return dueAt;
    return legalDueBy && legalDueBy > now && legalDueBy < attentionAt ? legalDueBy : attentionAt;
};

/**
 * A refund of a hand-recorded payment: the money goes back outside the app.
 *
 * @param refund - the refund, what it belongs to and how much is owed
 * @param dueAt - when it is overdue
 * @param legal - the legal deadline, when the law sets one
 */
export const refundOwedOpening = (
    refund: { refundId: string; orderId: string; amount: string; currency: string },
    dueAt: Date,
    legal?: TaskLegalDeadline
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.manual_refund_owed,
        params: {
            amount: refund.amount,
            currency: refund.currency,
            ...(legal ? { legal } : {})
        }
    },
    routeSet: 'PaymentRefunding',
    links: [{ type: TaskLinkType.refund, id: refund.refundId }, order(refund.orderId)],
    dueAt
});

/**
 * The `payment.amount_mismatch` event's payload, restated structurally: a domain file may not
 * import the kernel's event map, and `tasks` hands the real payload in, where the compiler checks
 * the match.
 */
export interface AmountMismatchFacts {
    /** The payment that was frozen. */
    paymentId: string;
    /** The order that was canceled. */
    orderId: string;
    /** What the provider's success disagreed on or left out. */
    fields: TaskAmountMismatchParams['fields'];
    /** The figures frozen at the intent. */
    expected: { amount: string; currency: string };
    /** What the provider reported; a figure it left out is absent. */
    received: { amount?: string; currency?: string; paymentId?: string };
}

/**
 * A provider success that is not the payment frozen for the order. Told to administrators only:
 * it is a question about the books, not a refund anyone else can settle. The order is already
 * canceled and its refund open.
 *
 * @param payment - the payment and what the provider reported against it
 * @param payment.paymentId - the payment that was frozen
 * @param payment.orderId - the order that was canceled
 * @param payment.fields - what the provider's success disagreed on or left out
 * @param payment.expected - the figures frozen at the intent
 * @param payment.received - what the provider reported; a figure it left out is absent
 * @param dueAt - when it is overdue
 */
export const amountMismatchOpening = (payment: AmountMismatchFacts, dueAt: Date): ShopOpening => {
    const { expected, received } = payment;
    return {
        kind: TaskKind.review,
        review: {
            reason: TaskReason.amount_mismatch,
            params: {
                fields: [...payment.fields],
                expected: { amount: expected.amount, currency: expected.currency },
                received: {
                    ...(received.amount === undefined ? {} : { amount: received.amount }),
                    ...(received.currency === undefined ? {} : { currency: received.currency }),
                    ...(received.paymentId === undefined ? {} : { paymentId: received.paymentId })
                }
            }
        },
        routeSet: 'AuditDisplay',
        links: [{ type: TaskLinkType.payment, id: payment.paymentId }, order(payment.orderId)],
        dueAt
    };
};

/**
 * A refund made in the provider's own dashboard that the import could not record. The money
 * moved and the books do not show it: staff re-sync, or record it themselves.
 *
 * @param refund - the refund and what it belongs to
 * @param refund.paymentId - the payment it was made on
 * @param refund.orderId - the order of that payment
 * @param refund.refundRef - the provider's refund id, to find it in the dashboard
 * @param refund.amount - the refund's amount, a decimal
 * @param refund.currency - the ISO code the provider refunded in
 * @param refund.reason - why the import could not record it
 * @param dueAt - when it is overdue
 */
export const refundUnrecordedOpening = (
    refund: {
        paymentId: string;
        orderId: string;
        refundRef: string;
        amount: string;
        currency: string;
        reason: 'lost_race' | 'other_currency';
    },
    dueAt: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.refund_unrecorded,
        params: {
            refundRef: refund.refundRef,
            amount: refund.amount,
            currency: refund.currency,
            cause: refund.reason
        }
    },
    routeSet: 'PaymentRefunding',
    links: [{ type: TaskLinkType.payment, id: refund.paymentId }, order(refund.orderId)],
    dueAt
});

/**
 * A return asked for money and the payment could not give all of it: part already went back another
 * way, or no payment stands behind it. The return keeps what it owes; staff check whether the
 * earlier money was for this return and pay any rest outside the app.
 *
 * @param short - the return and the two figures
 * @param short.returnId - the return, the record the review links to
 * @param short.orderId - the order it came from
 * @param short.asked - what the return owes the buyer, a decimal
 * @param short.opened - what the refund record opened for, a decimal (`0.00` when none was)
 * @param short.currency - the ISO code of both figures
 * @param short.cause - `no_payment`: nothing paid stands behind the return; `used_up`: the payment had less left;
 *   `chargeback_lost`: the buyer's bank already gave the money back
 * @param dueAt - when it is overdue
 */
export const returnRefundShortOpening = (
    short: {
        returnId: string;
        orderId: string;
        asked: string;
        opened: string;
        currency: string;
        cause: 'no_payment' | 'used_up' | 'chargeback_lost';
    },
    dueAt: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.return_refund_short,
        params: {
            asked: short.asked,
            opened: short.opened,
            currency: short.currency,
            cause: short.cause
        }
    },
    routeSet: 'ReturnReceiving',
    links: [{ type: TaskLinkType.return, id: short.returnId }, order(short.orderId)],
    dueAt
});

/**
 * An order paid with nothing set aside for it.
 *
 * @param now - the clock
 */
export const paidWithoutHoldOpening = (orderId: string, now: Date): ShopOpening => ({
    kind: TaskKind.review,
    review: { reason: TaskReason.paid_without_hold },
    routeSet: 'InventoryManagement',
    links: [order(orderId)],
    dueAt: new Date(now.getTime() + ORPHAN_WINDOW_MS)
});

/**
 * A tax class the shop cannot sell: it has no VAT rate in force. The staff who set the rates add
 * one; the review clears when a rate is added.
 *
 * @param taxClass - the class with no rate, the review's record
 * @param now - the clock
 */
export const taxRateMissingOpening = (taxClass: string, now: Date): ShopOpening => ({
    kind: TaskKind.review,
    review: { reason: TaskReason.tax_rate_missing },
    routeSet: 'TaxRuleManagement',
    links: [{ type: TaskLinkType.tax_class, id: taxClass }],
    dueAt: new Date(now.getTime() + TAX_RATE_WINDOW_MS)
});

/**
 * A refund the provider refused for good: the money has to go back another way.
 *
 * @param refund - the refund and what it belongs to
 * @param refund.refundId - the refund record
 * @param refund.orderId - the order it pays back
 * @param refund.failureReason - the closed code of the refusal
 * @param dueAt - when it is overdue
 * @param legal - the legal deadline and its rule, when the law sets one
 */
export const refundRefusedOpening = (
    refund: { refundId: string; orderId: string; failureReason: RefundFailureReason },
    dueAt: Date,
    legal?: TaskLegalDeadline
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.refund_refused,
        params: { failureReason: refund.failureReason, ...(legal ? { legal } : {}) }
    },
    routeSet: 'PaymentRefunding',
    links: [{ type: TaskLinkType.refund, id: refund.refundId }, order(refund.orderId)],
    dueAt
});

/**
 * A refund the bank sent back after it had settled: the shop owes the money again.
 *
 * @param refund - the refund and what it belongs to
 * @param refund.refundId - the refund record
 * @param refund.orderId - the order it pays back
 * @param refund.failureReason - the closed code the provider gave
 * @param dueAt - when it is overdue
 * @param legal - the legal deadline and its rule, when the law sets one
 */
export const refundReversedOpening = (
    refund: { refundId: string; orderId: string; failureReason: RefundFailureReason },
    dueAt: Date,
    legal?: TaskLegalDeadline
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.refund_reversed,
        params: { failureReason: refund.failureReason, ...(legal ? { legal } : {}) }
    },
    routeSet: 'PaymentRefunding',
    links: [{ type: TaskLinkType.refund, id: refund.refundId }, order(refund.orderId)],
    dueAt
});

/** What a dispute's end says about a refund it had refused, as the payments module reported it. */
export interface RefundOwedAfterDispute {
    refundId: string;
    orderId: string;
    amount: string;
    /** The payment's currency, the refund's too. */
    currency: string;
    /** `true` when the bank took the refund back after it settled, else it was refused. */
    reversed: boolean;
    /** `true` when ANY dispute on the payment kept money: the buyer already has it. */
    bankKept: boolean;
    /** The currency of a kept dispute in another currency than the payment's, if there is one. */
    otherCurrency?: string | undefined;
    /** `true` when staff had marked the refund returned and a late win makes it owed again. */
    markedReturned?: boolean | undefined;
    /** `true` when a lost dispute flipped to won, for the wording. */
    followsFlip?: boolean | undefined;
}

/**
 * A refund that waited for its dispute to end, and is owed again now it has. Opens the same review
 * as a refusal or a bounce, its figures saying how the dispute ended so staff do not pay twice.
 *
 * A figure is kept only where it changes what staff do, since a changed figure replaces the open
 * review: `otherCurrency` when the bank kept money, `followsFlip` when the shop won.
 *
 * @param refund - the refund and how the dispute ended
 * @param dueAt - when it is overdue: never already past, see {@link refundAfterDisputeDueAt}
 * @param legal - the legal deadline and its rule, when the law sets one
 */
export const refundOwedAfterDisputeOpening = (
    refund: RefundOwedAfterDispute,
    dueAt: Date,
    legal?: TaskLegalDeadline
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: refund.reversed ? TaskReason.refund_reversed : TaskReason.refund_refused,
        params: {
            ...(legal ? { legal } : {}),
            afterDispute: {
                amount: refund.amount,
                currency: refund.currency,
                bankKept: refund.bankKept,
                ...(refund.bankKept && refund.otherCurrency !== undefined
                    ? { otherCurrency: refund.otherCurrency }
                    : {}),
                ...(refund.markedReturned ? { markedReturned: true } : {}),
                ...(!refund.bankKept && !refund.markedReturned && refund.followsFlip
                    ? { followsFlip: true }
                    : {})
            }
        }
    },
    routeSet: 'PaymentRefunding',
    links: [{ type: TaskLinkType.refund, id: refund.refundId }, order(refund.orderId)],
    dueAt
});

/**
 * A dispute the buyer's bank opened (or reopened) on a payment: the shop owes its evidence.
 *
 * @param dispute - the dispute as the provider last reported it
 * @param dispute.paymentId - the disputed payment
 * @param dispute.disputeId - the provider's dispute id: the review is keyed by it, so two disputes on one payment keep a review each
 * @param dispute.orderId - its order
 * @param dispute.kind - inquiry or chargeback
 * @param dispute.reason - the closed reason code
 * @param dispute.evidenceDueBy - the provider's deadline, an ISO instant, when it set one
 * @param fallbackDueAt - the date used when the provider set no deadline
 */
export const disputeNeedsProofOpening = (
    dispute: {
        paymentId: string;
        disputeId: string;
        orderId: string;
        kind: DisputeKind;
        reason: DisputeReason;
        evidenceDueBy?: string | undefined;
    },
    fallbackDueAt: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.dispute_needs_proof,
        params: {
            disputeKind: dispute.kind,
            disputeReason: dispute.reason,
            ...(dispute.evidenceDueBy ? { evidenceDueBy: dispute.evidenceDueBy } : {})
        }
    },
    routeSet: 'PaymentRefunding',
    links: [
        { type: TaskLinkType.dispute, id: dispute.disputeId },
        { type: TaskLinkType.payment, id: dispute.paymentId },
        order(dispute.orderId)
    ],
    dueAt: dispute.evidenceDueBy ? new Date(dispute.evidenceDueBy) : fallbackDueAt
});

/**
 * The wait after the proof is sent: nothing to do unless the bank runs late. Not a deadline of the
 * shop's, so no "due soon" reminder; it is overdue only past the bank's usual limit.
 *
 * @param dispute - the dispute as the provider last reported it
 * @param dispute.paymentId - the disputed payment
 * @param dispute.disputeId - the provider's dispute id, the review's first link
 * @param now - the clock
 */
export const disputeAwaitingBankOpening = (
    dispute: { paymentId: string; disputeId: string },
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: { reason: TaskReason.dispute_awaiting_bank },
    routeSet: 'PaymentRefunding',
    links: [
        { type: TaskLinkType.dispute, id: dispute.disputeId },
        { type: TaskLinkType.payment, id: dispute.paymentId }
    ],
    dueAt: new Date(now.getTime() + AWAITING_BANK_MS),
    noDueSoon: true
});

/** What a delay notice says, as far as the consent reminder is concerned. */
export interface DelayFacts {
    /** The fulfillment order the delay is on. */
    fulfillmentOrderId: string;
    /** The order it belongs to. */
    orderId: string;
    /** The date promised when ordering (ISO). */
    agreedAt: string;
    /** The date the buyer held before this notice (ISO); absent once told "no date yet". */
    promisedAt?: string | undefined;
    /** The date the notice names (ISO); absent when it names none. */
    expectedAt?: string | undefined;
    /** Where the order ships to. */
    shipCountry?: string | undefined;
}

/**
 * Whether the rule binds this shipment: a seller in the United States or a territory owes it to
 * every destination, and one anywhere else owes it to a buyer shipped to those places.
 *
 * @param shopCountry - the shop's own country, when configured
 * @param shipCountry - where the order ships to, when known
 */
const bindsThisShipment = (shopCountry?: string, shipCountry?: string): boolean =>
    FTC_JURISDICTIONS.some((code) => code === shopCountry || code === shipCountry);

/**
 * The reminder that a person must ask the buyer's consent to a delay (16 CFR 435.2(b)). The shop
 * never asks and never cancels: this is the note that someone must, and by when.
 *
 * | Before this notice                    | Opens when                             | Legal date    |
 * | ------------------------------------- | -------------------------------------- | ------------- |
 * | the buyer holds the date they ordered | no new date, or one past agreed + 30 d | agreed + 30 d |
 * | the buyer holds a later date          | no new date, or one past that date     | that date     |
 * | the buyer was told "no date yet"      | never: the earlier task stands         |               |
 *
 * The review is due a day before the legal date and names that date (`legalDay`).
 *
 * @param delay - the notice
 * @param shopCountry - the shop's own country: in the United States every destination counts
 * @param timeZone - the shop's calendar, for the day the review names
 * @returns what to open, or `undefined` when no consent is owed
 */
export const consentDueOpening = (
    delay: DelayFacts,
    shopCountry: string | undefined,
    timeZone: string
): ShopOpening | undefined => {
    if (!bindsThisShipment(shopCountry, delay.shipCountry)) return undefined;
    // Told "no date yet" earlier: the task that was opened then still stands.
    if (!delay.promisedAt) return undefined;

    const agreed = new Date(delay.agreedAt).getTime();
    const promised = new Date(delay.promisedAt).getTime();
    const held = promised > agreed ? promised : agreed + FTC_GRACE_MS;
    // A later date inside what the buyer already holds needs no new consent.
    if (delay.expectedAt && new Date(delay.expectedAt).getTime() <= held) return undefined;

    return {
        kind: TaskKind.review,
        review: {
            reason: TaskReason.consent_due,
            params: { legalDay: dayInZone(new Date(held), timeZone) }
        },
        routeSet: 'OrderEditing',
        links: [
            { type: TaskLinkType.fulfillment_order, id: delay.fulfillmentOrderId },
            order(delay.orderId)
        ],
        dueAt: dayBefore(new Date(held))
    };
};

/**
 * An account the shop's rule flagged for review: paid cancellations over the limit.
 *
 * @param userId - the flagged account
 * @param now - the clock
 */
export const accountReviewOpening = (userId: string, now: Date): ShopOpening => ({
    kind: TaskKind.review,
    review: { reason: TaskReason.account_review },
    routeSet: 'PurchaseHoldManagement',
    links: [{ type: TaskLinkType.user, id: userId }],
    subjectId: userId,
    dueAt: new Date(now.getTime() + REVIEW_WINDOW_MS)
});

/** How long staff have to review a credit note, a reissue, a category or a stamp: a working week. */
const INVOICE_REVIEW_WINDOW_MS = 5 * DAY_MS;

/** How long an e-invoice the network rejected may wait before it is overdue. */
const EINVOICE_WINDOW_MS = 2 * DAY_MS;

/**
 * A refund that was bigger than what the invoice had left: the credit note covers less than the
 * buyer was paid. Staff decide whether a credit note is owed for the rest.
 *
 * @param short - the order, the refund's payment and the figures
 * @param short.orderId - the order the credit is about
 * @param short.paymentId - the payment the refund came off, the review's first link
 * @param short.asked - what the refund asked for, a decimal
 * @param short.credited - what the credit note covers
 * @param short.uncovered - what has no credit note
 * @param short.currency - of the three amounts
 * @param short.overRefunded - whether the payment is also over-refunded
 * @param short.byHandNotes - the notes issued by hand that still stand, and which can be reversed
 * @param now - the clock
 */
export const creditNoteShortOpening = (
    short: {
        orderId: string;
        paymentId: string;
        asked: string;
        credited: string;
        uncovered: string;
        currency: string;
        overRefunded: boolean;
        byHandNotes: TaskCreditNoteShortParams['byHandNotes'];
    },
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.credit_note_short,
        params: {
            asked: short.asked,
            credited: short.credited,
            uncovered: short.uncovered,
            currency: short.currency,
            overRefunded: short.overRefunded,
            byHandNotes: short.byHandNotes
        }
    },
    routeSet: 'CreditNoteIssuing',
    links: [{ type: TaskLinkType.payment, id: short.paymentId }, order(short.orderId)],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * A refund's credit note may credit the same money as a note staff issued by hand. One per order.
 *
 * @param doubled - the order and the event's figures
 * @param doubled.orderId - the order the notes are about
 * @param doubled.currency - of every amount
 * @param doubled.notes - the notes, oldest first
 * @param doubled.units - the products credited more often than they came back
 * @param doubled.uncovered - what the refund left without a note, only when there is some
 * @param now - the clock
 */
export const creditedTwiceOpening = (
    { orderId, currency, notes, units, uncovered }: { orderId: string } & TaskCreditedTwiceParams,
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.credited_twice,
        params: { currency, notes, units, ...(uncovered === undefined ? {} : { uncovered }) }
    },
    routeSet: 'CreditNoteIssuing',
    links: [order(orderId)],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * Staff canceled an order with no refund while its invoice still stands.
 *
 * @param orderId - whose invoice still stands
 * @param now - the clock
 */
export const canceledWithoutRefundOpening = (orderId: string, now: Date): ShopOpening => ({
    kind: TaskKind.review,
    review: { reason: TaskReason.canceled_without_refund },
    routeSet: 'CreditNoteIssuing',
    links: [order(orderId)],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * An invoice the e-invoice network rejected. "Never issued" is a data problem staff fix and send
 * again with the same number and date; "refused by the buyer" is corrected through the billing
 * address.
 *
 * @param rejected - the document and why it was rejected
 * @param rejected.orderId - the order the invoice belongs to
 * @param rejected.number - the document's number
 * @param rejected.rejection - which kind of rejection
 * @param rejected.reason - the network's words, when it gave any
 * @param now - the clock
 */
export const einvoiceRejectedOpening = (
    rejected: {
        orderId: string;
        documentId: string;
        number: string;
        rejection: 'never_issued' | 'refused_by_buyer';
        reason?: string | undefined;
    },
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.einvoice_rejected,
        params: {
            number: rejected.number,
            rejection: rejected.rejection,
            ...(rejected.reason ? { networkReason: rejected.reason } : {})
        }
    },
    routeSet: 'OrderEditing',
    links: [order(rejected.orderId)],
    dueAt: new Date(now.getTime() + EINVOICE_WINDOW_MS)
});

/**
 * Cross-border digital sales are paused at checkout: last year went over the EU-wide threshold, or
 * this year reached the shop's stop mark. Staff who manage the invoicing settings decide.
 *
 * @param pause - the year and why
 * @param pause.year - the year counted
 * @param pause.reason - what stopped the sales
 * @param now - the clock
 */
export const digitalPausedOpening = (
    pause: { year: number; reason: 'last_year_over_threshold' | 'stop_mark' },
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: { reason: TaskReason.digital_cross_border_paused, params: { cause: pause.reason } },
    routeSet: 'InvoicingSettingManagement',
    links: [{ type: TaskLinkType.year, id: String(pause.year) }],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * This year's cross-border digital sales are at or over 90 percent of the stop mark.
 *
 * @param near - the count and the stop mark
 * @param near.year - the year counted
 * @param near.count - the counted net amount
 * @param near.stopMark - the stop mark in the settings
 * @param near.currency - of the count and the mark
 * @param now - the clock
 */
export const digitalNearPauseOpening = (
    near: { year: number; count: string; stopMark: string; currency: string },
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.digital_cross_border_near_pause,
        params: { count: near.count, stopMark: near.stopMark, currency: near.currency }
    },
    routeSet: 'InvoicingSettingManagement',
    links: [{ type: TaskLinkType.year, id: String(near.year) }],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * Money arrived for digital goods with no card country to check against the billing country (a
 * bank transfer, or a provider that does not say). Staff check where the buyer lives.
 *
 * @param orderId - the order with the digital lines
 * @param now - the clock
 */
export const digitalCountryUnverifiedOpening = (orderId: string, now: Date): ShopOpening => ({
    kind: TaskKind.review,
    review: { reason: TaskReason.digital_country_unverified },
    routeSet: 'OrderEditing',
    links: [order(orderId)],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * An invoice was reissued with adjustment lines: money kept on returned items, per VAT category and
 * rate. Staff have the accountant check it.
 *
 * @param reissue - what the reissue carried
 * @param reissue.orderId - the order whose invoice was reissued
 * @param reissue.number - the new invoice's number
 * @param reissue.adjustments - what each adjustment line nets
 * @param reissue.currency - of those amounts
 * @param now - the clock
 */
export const invoiceReissueReviewOpening = (
    reissue: {
        orderId: string;
        number: string;
        adjustments: readonly { category: 'S' | 'Z' | 'E'; rate: number; amount: string }[];
        currency: string;
    },
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.invoice_reissue_review,
        params: {
            number: reissue.number,
            currency: reissue.currency,
            adjustments: reissue.adjustments.map(({ category, rate, amount }) => ({
                category,
                rate,
                amount
            }))
        }
    },
    routeSet: 'CreditNoteIssuing',
    links: [order(reissue.orderId)],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * Lines whose class dropped to 0 percent before payment kept their taxed rate: staff pick `Z` or
 * `E` for each.
 *
 * @param unresolved - the order and its lines
 * @param unresolved.orderId - the order whose lines need a category
 * @param unresolved.paidOn - the payment day on the shop calendar
 * @param unresolved.lines - the lines left unresolved, each with the day its class's 0 % entry started
 * @param now - the clock
 */
export const taxCategoryReviewOpening = (
    unresolved: {
        orderId: string;
        paidOn: string;
        lines: readonly { productId: string; taxClass: string; zeroSince?: string }[];
    },
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.tax_category_review,
        params: {
            paidOn: unresolved.paidOn,
            lines: unresolved.lines.map(({ productId, taxClass, zeroSince }) => ({
                productId,
                taxClass,
                ...(zeroSince === undefined ? {} : { zeroSince })
            }))
        }
    },
    routeSet: 'CreditNoteIssuing',
    links: [order(unresolved.orderId)],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * A VAT category fix was refused: a credit note, or an earlier adjustment, put an amount with no
 * product on the line's VAT row, and the fix would leave it at the old VAT. Linked to the order and
 * the line's product, so each line has a review of its own. The notes are figures, not links: links
 * are the dedup key, and a shorter note list would then open a second review.
 *
 * @param blocked - what the refusal saw
 * @param now - the clock
 */
export const lineCategoryBlockedOpening = (
    blocked: Omit<TaskLineCategoryBlockedParams, 'number'> & {
        orderId: string;
        invoiceNumber: string;
        productId: string;
    },
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.line_category_blocked,
        params: {
            number: blocked.invoiceNumber,
            title: blocked.title,
            category: blocked.category,
            rate: blocked.rate,
            currency: blocked.currency,
            // The event also names each note by id: staff read numbers, so the id stays behind.
            notes: blocked.notes.map(({ number, amount, total, reversible }) => ({
                number,
                amount,
                total,
                reversible
            })),
            ...(blocked.adjustment === undefined ? {} : { adjustment: blocked.adjustment })
        }
    },
    routeSet: 'CreditNoteIssuing',
    links: [order(blocked.orderId), { type: TaskLinkType.product, id: blocked.productId }],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * A stamped document went to a buyer outside Italy under an e-invoice provider that does not send
 * through SdI, so its stamp duty must be paid another way.
 *
 * @param stamped - the document
 * @param stamped.orderId - the order the stamped document belongs to
 * @param stamped.number - the document's number
 * @param now - the clock
 */
export const stampOutsideSdiOpening = (
    stamped: {
        orderId: string;
        number: string;
        documentKind: 'invoice' | 'credit_note' | 'debit_note';
    },
    now: Date
): ShopOpening => ({
    kind: TaskKind.review,
    review: {
        reason: TaskReason.stamp_outside_sdi,
        params: { number: stamped.number, documentKind: stamped.documentKind }
    },
    routeSet: 'CreditNoteIssuing',
    links: [order(stamped.orderId)],
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});
