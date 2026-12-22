/**
 * @module
 * What each shop situation opens, as pure data: the kind, the record it is about, the set that
 * works it, the words staff read and the date it is due. A payment, stock or delivery event goes
 * in; a task's first facts come out ({@link ShopOpening}). The dedup key and the
 * write are `tasks`' business.
 *
 * Texts are English and carry ids only, never a name or an address: they sit in the inbox of
 * every staff member who holds the set, and the linked record has the rest.
 */

import { RefundDueRule, RefundFailureReason, TaskKind, TaskLinkType } from '@types';
import type { PermissionSetName } from '@api/permission-vocabulary';
import { DAY_MS, HOUR_MS } from '@domain-primitives/time';

/**
 * The first facts of a shop task: `tasks`' `SystemOpening` without `work`.
 * Declared here, structurally, because a domain file may not import a sibling module. The
 * service adds the staff screen and hands the result to `tasks`, where the compiler checks the match.
 */
export interface ShopOpening {
    /** The situation. */
    kind: TaskKind;
    /** The permission set that works it; its holders are who hear of it. */
    routeSet: PermissionSetName;
    /** The record it is about. */
    link: { type: TaskLinkType; id: string };
    /** The account it is about, when there is one: the export and erasure follow it. */
    subjectId?: string;
    /** The inbox line. */
    subject: string;
    /** The task's body. */
    message: string;
    /** When it is overdue. */
    dueAt: Date;
    /** Set for a wait on someone else: no "due soon" reminder, see `SystemOpening`. */
    noDueSoon?: true;
}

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
 * A refund of a hand-recorded payment: the money goes back outside the app.
 *
 * @param refund - the refund and what it belongs to
 * @param refund.refundId - the refund record
 * @param refund.orderId - the order it pays back
 * @param dueAt - when it is overdue
 */
export const refundOwedOpening = (
    refund: { refundId: string; orderId: string },
    dueAt: Date
): ShopOpening => ({
    kind: TaskKind.manual_refund_owed,
    routeSet: 'PaymentRefunding',
    link: { type: TaskLinkType.refund, id: refund.refundId },
    subject: 'Refund owed by hand',
    message: `Refund ${refund.refundId} on order ${refund.orderId} was paid by hand. Send the money back, then mark the refund returned.`,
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
    /** Which of amount, currency and paymentId disagreed. */
    fields: string[];
    /** The figures frozen at the intent. */
    expected: { amount: string; currency: string };
    /** What the provider reported; a figure it left out is absent. */
    received: { amount?: string; currency?: string; paymentId?: string };
}

/** What a figure reads as when the provider left it out. */
const reported = (value: string | undefined): string => value ?? 'not reported';

/**
 * A provider success that is not the payment frozen for the order. Told to administrators only:
 * it is a question about the books, not a refund anyone else can settle.
 *
 * The order is already canceled and its refund open. The text names what disagreed and the real
 * doors to follow it; the provider's own payment id is shown as the plain text it is.
 *
 * @param payment - the payment and what the provider reported against it
 * @param payment.paymentId - the payment that was frozen
 * @param payment.orderId - the order that was canceled
 * @param payment.fields - which of amount, currency and paymentId disagreed
 * @param payment.expected - the figures frozen at the intent
 * @param payment.received - what the provider reported; a figure it left out is absent
 * @param dueAt - when it is overdue
 */
export const amountMismatchOpening = (payment: AmountMismatchFacts, dueAt: Date): ShopOpening => {
    const { expected, received } = payment;
    return {
        kind: TaskKind.amount_mismatch,
        routeSet: 'AuditDisplay',
        link: { type: TaskLinkType.payment, id: payment.paymentId },
        subject: 'Payment amount mismatch',
        message: [
            `The provider reported a success for order ${payment.orderId} that is not payment ${payment.paymentId} (differs: ${payment.fields.join(', ')}).`,
            `Expected: ${expected.amount} ${expected.currency}. Received: ${reported(received.amount)} ${reported(received.currency)}, on payment id ${reported(received.paymentId)}.`,
            // No amount reported: nothing was written over the frozen figures, so the refund asks for those.
            received.amount === undefined
                ? `The order was canceled. The refund is attempted with the original figures (${expected.amount} ${expected.currency}) and the provider may refuse it; the refund sweep retries, and a final refusal opens a refund_refused task.`
                : 'The order was canceled and the money is being returned by itself: the refund sweep retries, and a final refusal opens its own task.',
            `Next: GET /payments/${payment.paymentId} shows its refunds and whether the money went back; POST /payments/${payment.paymentId}/refunds/sync re-reads the provider's refunds; /audit holds the payment.amount_mismatch row; ask the provider why the figures differ.`,
            'Close this once you know why.'
        ].join(' '),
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
    kind: TaskKind.refund_unrecorded,
    routeSet: 'PaymentRefunding',
    link: { type: TaskLinkType.payment, id: refund.paymentId },
    subject: 'Refund made at the provider is not recorded',
    message:
        `A refund of ${refund.amount} ${refund.currency} (${refund.refundRef}) was made at the provider on payment ${refund.paymentId} of order ${refund.orderId}, and the shop has not recorded it. ` +
        (refund.reason === 'lost_race'
            ? 'Press "Re-sync refunds" on the payment, then close this.'
            : 'It is in another currency than the payment, so "Re-sync refunds" will not import it: record it outside the app (your accountant), then close this. A later re-sync or refund on this payment reminds you again.'),
    dueAt
});

/**
 * A return asked for money and the payment could not give all of it: part already went back another
 * way, or no payment stands behind it. The return keeps what it owes; staff check whether the
 * earlier money was for this return and pay any rest outside the app.
 *
 * @param short - the return and the two figures
 * @param short.returnId - the return, the record the to-do links to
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
    kind: TaskKind.return_refund_short,
    routeSet: 'ReturnReceiving',
    link: { type: TaskLinkType.return, id: short.returnId },
    subject: 'Return refund is smaller than owed',
    message:
        short.cause === 'chargeback_lost'
            ? `Return ${short.returnId} of order ${short.orderId}: ${short.asked} ${short.currency} was owed. ` +
              "The buyer's bank already gave the money back (lost chargeback). Do not refund again. Close the return. Ask your accountant whether a credit note is needed."
            : `Return ${short.returnId} of order ${short.orderId}: ${short.asked} ${short.currency} was owed, ${short.opened} ${short.currency} could be sent; ` +
              (short.cause === 'no_payment'
                  ? 'no succeeded payment stands behind the order, so nothing was sent. '
                  : 'the rest of the payment already went back another way. ') +
              'Check whether the buyer got what this return is owed and pay any rest outside the app. ' +
              'A return that is still received stays open until you press "Close return" on it, which clears this; otherwise close this yourself.',
    dueAt
});

/**
 * An order paid with nothing set aside for it.
 *
 * @param now - the clock
 */
export const paidWithoutHoldOpening = (orderId: string, now: Date): ShopOpening => ({
    kind: TaskKind.paid_without_hold,
    routeSet: 'InventoryManagement',
    link: { type: TaskLinkType.order, id: orderId },
    subject: 'Paid order without stock set aside',
    message: `Order ${orderId} is paid but no units were set aside for it. Find stock or cancel and refund it.`,
    dueAt: new Date(now.getTime() + ORPHAN_WINDOW_MS)
});

/**
 * A tax class the shop cannot sell: it has no VAT rate in force. The staff who set the rates add
 * one; the to-do clears when a rate is added.
 *
 * @param taxClass - the class with no rate, the to-do's record
 * @param now - the clock
 */
export const taxRateMissingOpening = (taxClass: string, now: Date): ShopOpening => ({
    kind: TaskKind.tax_rate_missing,
    routeSet: 'TaxRuleManagement',
    link: { type: TaskLinkType.tax_class, id: taxClass },
    subject: `No VAT rate for the "${taxClass}" class`,
    message: `Products in the "${taxClass}" tax class cannot be sold: the shop has no VAT rate in force for it. Add a rate on the VAT rates screen.`,
    dueAt: new Date(now.getTime() + TAX_RATE_WINDOW_MS)
});

/** The legal deadline of a refund, as the to-do says it: the rule and the shop's calendar day. */
export interface LegalDeadline {
    /** Which rule sets the date. */
    rule: RefundDueRule;
    /** The deadline's day in the shop's zone, `YYYY-MM-DD`. */
    day: string;
}

/**
 * The sentence that puts the rule beside the date, so staff see why it is due then. A faulty item
 * is due the moment the goods or the proof came, so the date has already passed: "refund now".
 *
 * @param legal - the refund's legal deadline, when the law sets one
 * @returns the sentence with its leading space, or an empty string
 */
const legalDeadlineNote = (legal: LegalDeadline | undefined): string => {
    if (!legal) return '';
    return legal.rule === RefundDueRule.withdrawal
        ? ` Legal refund deadline (withdrawal): ${legal.day}.`
        : ' Legal refund deadline (faulty item): refund now.';
};

/**
 * The extra advice for a refund a dispute refused or took back while no dispute is open: the
 * dispute's outcome decides what staff do, and only the provider's dashboard shows it.
 *
 * @param failureReason - the closed code the provider gave
 * @param advice - what to do once the outcome is known
 * @returns the sentence with its leading space, or an empty string for any other reason
 */
const disputeAdvice = (failureReason: string, advice: string): string =>
    failureReason === RefundFailureReason.disputed
        ? ` A dispute caused this and none is open: check it in the provider's dashboard first. ${advice}`
        : '';

/** What staff do with a refused refund once they know how the dispute ended. */
const REFUSED_DISPUTE_ADVICE =
    'If the bank kept the money, pay any small rest outside the app, then mark the refund returned; if the shop won, void the refund and refund by card.';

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
    refund: { refundId: string; orderId: string; failureReason: string },
    dueAt: Date,
    legal?: LegalDeadline
): ShopOpening => ({
    kind: TaskKind.refund_refused,
    routeSet: 'PaymentRefunding',
    link: { type: TaskLinkType.refund, id: refund.refundId },
    subject: 'Refund refused by the provider',
    message: `Refund ${refund.refundId} on order ${refund.orderId} was refused for good (${refund.failureReason}). Return the money another way, then mark the refund returned.${disputeAdvice(refund.failureReason, REFUSED_DISPUTE_ADVICE)}${legalDeadlineNote(legal)}`,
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
    refund: { refundId: string; orderId: string; failureReason: string },
    dueAt: Date,
    legal?: LegalDeadline
): ShopOpening => ({
    kind: TaskKind.refund_reversed,
    routeSet: 'PaymentRefunding',
    link: { type: TaskLinkType.refund, id: refund.refundId },
    subject: 'Refund sent back by the bank',
    message: `Refund ${refund.refundId} on order ${refund.orderId} settled, but the bank returned it (${refund.failureReason}). Agree a way with the buyer, pay, then mark the refund returned.${disputeAdvice(refund.failureReason, 'Do not pay twice: if the bank kept the money, the buyer already has it.')}${legalDeadlineNote(legal)}`,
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
 * What staff do with the refund now that its dispute is over, the outcome first.
 *
 * @param refund - the refund and how the dispute ended
 */
const afterDisputeAdvice = (refund: RefundOwedAfterDispute): string => {
    if (refund.markedReturned)
        return 'The refund was marked returned because the bank had kept the money, but the dispute was then won: the bank took the money back from the buyer, so they are owed it again. Agree a way with the buyer, pay outside the app, then close this to-do.';
    if (refund.bankKept)
        return `The dispute ended and the bank kept the money, so the buyer already has it: pay nothing again, just mark the refund returned. If the payment has several disputes, check each one in the provider's dashboard first: the app cannot tell which of them held this refund.${
            refund.otherCurrency
                ? ` A dispute on this payment was in ${refund.otherCurrency}, not the payment's ${refund.currency}, so the app did not subtract it: check the amount in the provider's dashboard before any refund or return.`
                : ''
        }`;
    if (refund.followsFlip)
        return refund.reversed
            ? 'The dispute was first lost, then won, so the money is back with the shop and any earlier advice to mark this returned is out of date. Agree a way with the buyer, pay, then mark the refund returned.'
            : 'The dispute was first lost, then won, so the money is back with the shop and any earlier advice to mark this returned is out of date. Void the refund, then refund the buyer by card.';
    return refund.reversed
        ? "The dispute ended in the shop's favour, so the money stayed with the shop. Agree a way with the buyer, pay, then mark the refund returned."
        : "The dispute ended in the shop's favour, so the money stayed with the shop. Void the refund, then refund the buyer by card.";
};

/**
 * A refund that waited for its dispute to end, and is owed again now it has. Opens the same to-do
 * as a refusal or a bounce, with the outcome first so staff do not pay twice.
 *
 * @param refund - the refund and how the dispute ended
 * @param dueAt - when it is overdue: never already past, see the handler
 * @param legal - the legal deadline and its rule, when the law sets one
 */
export const refundOwedAfterDisputeOpening = (
    refund: RefundOwedAfterDispute,
    dueAt: Date,
    legal?: LegalDeadline
): ShopOpening => ({
    kind: refund.reversed ? TaskKind.refund_reversed : TaskKind.refund_refused,
    routeSet: 'PaymentRefunding',
    link: { type: TaskLinkType.refund, id: refund.refundId },
    subject: refund.reversed ? 'Refund sent back by the bank' : 'Refund refused by the provider',
    message: `Refund ${refund.refundId} of ${refund.amount} ${refund.currency} on order ${refund.orderId} ${refund.markedReturned ? 'is owed again after a dispute.' : 'was held back by a dispute.'} ${afterDisputeAdvice(refund)}${legalDeadlineNote(legal)}`,
    dueAt
});

/**
 * A dispute the buyer's bank opened (or reopened) on a payment.
 *
 * @param dispute - the dispute as the provider last reported it
 * @param dispute.paymentId - the disputed payment
 * @param dispute.disputeId - the provider's dispute id: the to-do is keyed by it, so two disputes on one payment keep a to-do each
 * @param dispute.orderId - its order
 * @param dispute.kind - inquiry or chargeback
 * @param dispute.reason - the closed reason code
 * @param dispute.evidenceDueBy - the provider's deadline, an ISO instant, when it set one
 * @param fallbackDueAt - the date used when the provider set no deadline
 */
export const disputeOpening = (
    dispute: {
        paymentId: string;
        disputeId: string;
        orderId: string;
        kind: string;
        reason: string;
        evidenceDueBy?: string | undefined;
    },
    fallbackDueAt: Date
): ShopOpening => ({
    kind: TaskKind.dispute,
    routeSet: 'PaymentRefunding',
    link: { type: TaskLinkType.dispute, id: dispute.disputeId },
    subject: `Payment dispute (${dispute.kind})`,
    message: `The buyer's bank opened a ${dispute.kind} on payment ${dispute.paymentId} of order ${dispute.orderId} (${dispute.reason}). Send the evidence in the provider's dashboard before the deadline.`,
    dueAt: dispute.evidenceDueBy ? new Date(dispute.evidenceDueBy) : fallbackDueAt
});

/**
 * The wait after the proof is sent: nothing to do unless the bank runs late. Not a deadline of the
 * shop's, so no "due soon" reminder; it is overdue only past the bank's usual limit.
 *
 * @param dispute - the dispute as the provider last reported it
 * @param dispute.paymentId - the disputed payment
 * @param dispute.disputeId - the provider's dispute id, the to-do's link
 * @param now - the clock
 */
export const disputeAwaitingBankOpening = (
    dispute: { paymentId: string; disputeId: string },
    now: Date
): ShopOpening => ({
    kind: TaskKind.dispute_awaiting_bank,
    routeSet: 'PaymentRefunding',
    link: { type: TaskLinkType.dispute, id: dispute.disputeId },
    subject: 'Dispute: waiting for the bank',
    message: `Proof sent. Waiting for the bank's decision on payment ${dispute.paymentId}. Nothing to do unless it runs late.`,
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
 * | Before this notice                   | Opens when                              | Due                  |
 * | ------------------------------------ | --------------------------------------- | -------------------- |
 * | the buyer holds the date they ordered | no new date, or one past agreed + 30 d  | agreed + 30 d        |
 * | the buyer holds a later date          | no new date, or one past that date      | that date            |
 * | the buyer was told "no date yet"      | never: the earlier task stands        |                      |
 *
 * @param delay - the notice
 * @param shopCountry - the shop's own country: in the United States every destination counts
 * @returns what to open, or `undefined` when no consent is owed
 */
export const consentDueOpening = (
    delay: DelayFacts,
    shopCountry?: string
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
        kind: TaskKind.consent_due,
        routeSet: 'OrderEditing',
        link: { type: TaskLinkType.fulfillment_order, id: delay.fulfillmentOrderId },
        subject: 'Delay: the buyer must be asked',
        message: `Order ${delay.orderId} will not ship by the date the buyer holds. Ask them whether they accept the delay; if they do not answer or refuse, cancel and refund by the due date (16 CFR 435.2).`,
        dueAt: new Date(held)
    };
};

/**
 * An account the shop's rule flagged for review: paid cancellations over the limit.
 *
 * @param userId - the flagged account
 * @param now - the clock
 */
export const accountReviewOpening = (userId: string, now: Date): ShopOpening => ({
    kind: TaskKind.account_review,
    routeSet: 'PurchaseHoldManagement',
    link: { type: TaskLinkType.user, id: userId },
    subjectId: userId,
    subject: 'Account flagged for review',
    message: `Account ${userId} canceled paid orders over the limit. Review it: place a purchase hold, or lift the flag.`,
    dueAt: new Date(now.getTime() + REVIEW_WINDOW_MS)
});

/** How long staff have to review a credit note, a reissue, a category or a stamp: a working week. */
const INVOICE_REVIEW_WINDOW_MS = 5 * DAY_MS;

/** How long an e-invoice the network rejected may wait before it is overdue. */
const EINVOICE_WINDOW_MS = 2 * DAY_MS;

/**
 * What an order's credit documents leave open: a refund bigger than what the invoice had left, or a
 * cancel by an operator with no refund while the invoice still stands. Staff decide whether a credit
 * note is owed.
 *
 * @param orderId - the order the credit is about
 * @param text - what to tell staff, after the order id
 * @param now - the clock
 * @param paymentId - the payment a refund came off: the to-do links it instead of the order
 */
export const creditNoteReviewOpening = (
    orderId: string,
    text: string,
    now: Date,
    paymentId?: string
): ShopOpening => ({
    kind: TaskKind.credit_note_review,
    routeSet: 'CreditNoteIssuing',
    link:
        paymentId === undefined
            ? { type: TaskLinkType.order, id: orderId }
            : { type: TaskLinkType.payment, id: paymentId },
    subject: 'Credit note to review',
    message: `Order ${orderId}: ${text} Issue a credit note on the order page if one is owed.`,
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
    kind: TaskKind.einvoice_rejected,
    routeSet: 'OrderEditing',
    link: { type: TaskLinkType.order, id: rejected.orderId },
    subject: `E-invoice ${rejected.number} rejected`,
    message:
        `Invoice ${rejected.number} of order ${rejected.orderId} was rejected by the e-invoice network` +
        (rejected.reason ? `: ${rejected.reason}. ` : '. ') +
        (rejected.rejection === 'never_issued'
            ? 'It was never issued: fix the data it complains about, then send it again from the order page (same number, same date).'
            : "The buyer's side refused it: correct the billing address on the order, which cancels the invoice and issues a new one."),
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
    kind: TaskKind.digital_cross_border_paused,
    routeSet: 'InvoicingSettingManagement',
    link: { type: TaskLinkType.tax_class, id: String(pause.year) },
    subject: 'Digital sales to other EU countries are paused',
    message:
        (pause.reason === 'last_year_over_threshold'
            ? `Last year (${String(pause.year - 1)}) the cross-border digital sales went over the EU-wide threshold, so checkout refuses them.`
            : `This year (${String(pause.year)}) the cross-border digital sales reached the stop mark in the invoicing settings, so checkout refuses them.`) +
        ' Ask your accountant whether to register for the EU one-stop shop (OSS), then change the stop mark in the invoicing settings when it is decided.',
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});

/**
 * This year's cross-border digital sales are at or over 90 percent of the stop mark.
 *
 * @param near - the count and the stop mark
 * @param near.year - the year counted
 * @param near.count - the counted net amount
 * @param near.stopMark - the stop mark in the settings
 * @param now - the clock
 */
export const digitalNearPauseOpening = (
    near: { year: number; count: string; stopMark: string },
    now: Date
): ShopOpening => ({
    kind: TaskKind.digital_cross_border_near_pause,
    routeSet: 'InvoicingSettingManagement',
    link: { type: TaskLinkType.tax_class, id: String(near.year) },
    subject: 'Digital sales to other EU countries are near the pause',
    message: `This year's cross-border digital sales are ${near.count}, close to the stop mark of ${near.stopMark}. At the stop mark checkout pauses them. Ask your accountant whether to register for the EU one-stop shop (OSS) before then.`,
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
    kind: TaskKind.digital_country_unverified,
    routeSet: 'OrderEditing',
    link: { type: TaskLinkType.order, id: orderId },
    subject: "Digital order: the buyer's country is not verified",
    message: `Order ${orderId} has digital goods and was paid without a card country to check the billing country against. Check where the buyer lives and correct the billing address if it is wrong.`,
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
 * @param now - the clock
 */
export const invoiceReissueReviewOpening = (
    reissue: {
        orderId: string;
        number: string;
        adjustments: readonly { category: string; rate: number; amount: string }[];
    },
    now: Date
): ShopOpening => ({
    kind: TaskKind.invoice_reissue_review,
    routeSet: 'CreditNoteIssuing',
    link: { type: TaskLinkType.order, id: reissue.orderId },
    subject: `Invoice ${reissue.number} was reissued with an adjustment`,
    message:
        `Order ${reissue.orderId}: invoice ${reissue.number} replaced a cancelled one and carries adjustment lines: ` +
        reissue.adjustments
            .map((line) => `${line.amount} at ${line.category} ${String(line.rate * 100)}%`)
            .join(', ') +
        '. Have your accountant check it. The order page has the credit-note action that corrects it.',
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
    kind: TaskKind.tax_category_review,
    routeSet: 'CreditNoteIssuing',
    link: { type: TaskLinkType.order, id: unresolved.orderId },
    subject: 'Pick the VAT category of a line',
    message:
        `Order ${unresolved.orderId}: paid on ${unresolved.paidOn}, ${String(unresolved.lines.length)} line(s) were at 0% VAT that day and kept the rate they were sold at: ` +
        unresolved.lines
            .map(
                (line) =>
                    `product ${line.productId} (${line.taxClass}${line.zeroSince === undefined ? '' : `, 0% since ${line.zeroSince}`})`
            )
            .join(', ') +
        '. Ask your accountant whether each is zero-rated or exempt, then pick it on the order page; that reissues the invoice. Resolve this when done.',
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
    stamped: { orderId: string; number: string; documentKind: 'invoice' | 'credit_note' },
    now: Date
): ShopOpening => ({
    kind: TaskKind.stamp_outside_sdi,
    routeSet: 'CreditNoteIssuing',
    link: { type: TaskLinkType.order, id: stamped.orderId },
    subject: `Stamp duty of ${stamped.number} did not go through SdI`,
    message:
        `The ${stamped.documentKind === 'invoice' ? 'invoice' : 'credit note'} ${stamped.number} of order ${stamped.orderId} carries a stamp duty and went to a buyer outside Italy without passing through SdI. ` +
        "[LEGAL TEXT NEEDED: how a stamp on a non-SdI invoice is paid. Who writes it: the shop's accountant. Lorem ipsum dolor sit amet, consectetur adipiscing elit.] " +
        'Note how you settled it on this to-do, then resolve it.',
    dueAt: new Date(now.getTime() + INVOICE_REVIEW_WINDOW_MS)
});
