/**
 * @module
 * The staff reads behind the Payments page: the list, the refunds across every payment, and what
 * needs a person. All three are `readAll:Payment` routes, so every row carries the provider ids.
 *
 * Composition: the list asks `orders` for the page's order numbers and emails in one batch
 * (`orderService.findManyByIds`), the same shape `inventory` uses to name products.
 */

import type {
    AuthContext,
    Payment,
    PaymentAttentionCount,
    PaymentAttentionItem,
    RefundDueRule,
    RefundListItem,
    SearchPaymentsRequest
} from '@types';
import { PaymentAttentionKind } from '@types';
import {
    buildPaginatedMeta,
    normalizePagination,
    type PaginatedMeta,
    type PaginationInput
} from '@infrastructure/persistence/search';
import { orderService } from '@modules/orders';
import { paymentAttentionMinutes } from '../config';
import {
    displayStatusFilter,
    openDisputeFilter,
    parseReference,
    refundDueBy,
    refundedPastPaidBy
} from '../domain';
import {
    addMoney,
    NO_MONEY,
    padDecimal,
    toDecimalString,
    toMinorUnits
} from '@domain-primitives/money';
import type { PaymentDocument, RefundRecord } from '../model';
import {
    paymentRepository,
    type AttentionPage,
    type DisputeRow,
    type OverRefundedRow,
    type RefundAttentionRow,
    type RefundFilters,
    type RefundRow
} from '../repository';
import { callerScope } from './scope';
import { withActions, withGoodwillWindow } from './view';
import { MINUTE_MS } from '@domain-primitives/time';

/** A provider refund open since before this is stale: the attention list shows it. */
const staleCutoff = (): Date => new Date(Date.now() - paymentAttentionMinutes() * MINUTE_MS);

/**
 * One stored payment as a staff list row.
 *
 * @param payment - the stored row
 * @param order - its order's number and email, when `orders` knows it
 * @param authContext - the caller, whose `actions` the row carries
 */
const staffRow = (
    payment: PaymentDocument,
    order: { orderNumber: string; email: string } | undefined,
    authContext?: AuthContext
): Payment => ({
    /**
     * No order document is read for a list: `pay` is the payer's own step and stays false here, so
     * the row carries the same `actions.refund` the order page's panel does.
     */
    ...withActions(payment, undefined, authContext),
    ...(order ? { orderNumber: order.orderNumber, email: order.email } : {})
});

/**
 * One page of payments, filtered and sorted, with each row's order number and email.
 *
 * A `transferReference` is matched in its canonical form (spacing and case tolerated), and a code
 * that is not a valid RF reference finds nothing: an empty page, so nothing tells a staff member
 * that an almost-right code was close.
 *
 * @param filters - the validated search
 * @param authContext - the caller (already known to hold `readAll:Payment`)
 */
export const listPayments = (
    filters: SearchPaymentsRequest,
    authContext?: AuthContext
): Promise<{ items: Payment[]; meta: PaginatedMeta }> => {
    const canonical =
        filters.transferReference === undefined
            ? undefined
            : (parseReference(filters.transferReference) ?? null);
    if (canonical === null)
        return Promise.resolve({
            items: [],
            meta: buildPaginatedMeta(normalizePagination(filters), 0)
        });

    // The two label filters (what the page shows, an open dispute) are not fields of the row.
    const labels = [
        filters.displayStatus ? displayStatusFilter(filters.displayStatus) : undefined,
        filters.disputed ? openDisputeFilter() : undefined
    ].filter((label) => label !== undefined);
    return paymentRepository
        .searchStaff(
            canonical === undefined ? filters : { ...filters, transferReference: canonical },
            labels.length > 0 ? { $and: labels } : undefined,
            callerScope(authContext)
        )
        .then(({ items, meta }) =>
            orderService.findManyByIds(items.map((item) => String(item.orderId))).then((orders) => {
                const byId = new Map(orders.map((order) => [order.id, order]));
                return Promise.all(
                    items.map((item) =>
                        withGoodwillWindow(
                            staffRow(item, byId.get(String(item.orderId)), authContext),
                            item,
                            authContext
                        )
                    )
                ).then((rows) => ({ items: rows, meta }));
            })
        );
};

/**
 * One refund as a list row.
 * @param row - the unwound refund
 */
const refundRow = ({ paymentId, orderId, refund }: RefundRow): RefundListItem => ({
    id: String(refund._id),
    paymentId: String(paymentId),
    orderId: String(orderId),
    amount: refund.amount,
    currency: refund.currency,
    status: refund.status,
    reason: refund.reason,
    ...(refund.returnId ? { returnId: refund.returnId } : {}),
    ...(refund.providerRefundRef ? { providerRefundRef: refund.providerRefundRef } : {}),
    ...(refund.failureReason ? { failureReason: refund.failureReason } : {}),
    ...(refund.settledAt ? { settledAt: refund.settledAt.toISOString() } : {}),
    ...(refund.reversedAt ? { reversedAt: refund.reversedAt.toISOString() } : {}),
    createdAt: refund.createdAt.toISOString()
});

/**
 * One page of refunds across every payment, newest first.
 * @param filters - status, reason, order and date bounds
 */
export const listRefunds = (
    filters: RefundFilters
): Promise<{ items: RefundListItem[]; meta: PaginatedMeta }> =>
    paymentRepository
        .searchRefunds(filters)
        .then(({ items, meta }) => ({ items: items.map((row) => refundRow(row)), meta }));

/**
 * The legal deadline of a refund, as the attention row's `refundDueBy` and `refundDueRule` fields.
 * The deadline belongs to the refund, so every kind of row backed by one carries it; a refund the
 * law sets no deadline for (goodwill) carries none.
 *
 * @param refund - the open refund
 */
const dueByOf = (refund: RefundRecord): { refundDueBy?: string; refundDueRule?: RefundDueRule } => {
    const due = refundDueBy(refund);
    return due && refund.dueRule
        ? { refundDueBy: due.toISOString(), refundDueRule: refund.dueRule }
        : {};
};

/**
 * A needs-attention row from an open refund.
 * @param row - the unwound refund
 * @param kind - which source found it
 */
const refundAttention = (row: RefundRow, kind: PaymentAttentionKind): PaymentAttentionItem => ({
    kind,
    orderId: String(row.orderId),
    paymentId: String(row.paymentId),
    refundId: String(row.refund._id),
    amount: padDecimal(row.refund.amount, row.refund.currency),
    currency: row.refund.currency,
    ...(row.refund.failureReason ? { failureReason: row.refund.failureReason } : {}),
    // A reversed refund is a problem from the day it bounced, not from the day it was opened.
    since: (kind === PaymentAttentionKind.reversed_refund && row.refund.reversedAt
        ? row.refund.reversedAt
        : row.refund.createdAt
    ).toISOString(),
    ...dueByOf(row.refund)
});

/**
 * The open refund an outside refund left no room for, as an attention row (see
 * `exceedsRemaining`): with by how much it overshoots.
 *
 * @param row - the unwound refund, with the excess the query worked out
 */
const exceedingRow = (row: RefundAttentionRow): PaymentAttentionItem => ({
    ...refundAttention(row, PaymentAttentionKind.refund_exceeds_remaining),
    // Always set on this kind: the query works it out beside the filter that selects the row.
    ...(row.exceedsBy === undefined
        ? {}
        : { exceedsBy: padDecimal(row.exceedsBy, row.refund.currency) })
});

/**
 * A payment refunded past what was paid, as an attention row: the payment, since no single refund
 * is to blame.
 *
 * @param row - the payment's totals and the date of its latest settled refund
 */
const overRefundedRow = (row: OverRefundedRow): PaymentAttentionItem => ({
    kind: PaymentAttentionKind.over_refunded,
    orderId: String(row.orderId),
    paymentId: String(row.paymentId),
    amount: padDecimal(row.amountRefunded, row.currency),
    currency: row.currency,
    exceedsBy: toDecimalString(refundedPastPaidBy(row), row.currency),
    since: row.since.toISOString()
});

/**
 * How much of a payment has been returned for good: its settled refunds that were not taken back.
 */
const refundedForGood = (payment: Pick<DisputeRow, 'refunds' | 'currency'>): string =>
    toDecimalString(
        addMoney(
            ...payment.refunds
                .filter((refund) => refund.status === 'succeeded' && !refund.reversedAt)
                .map((refund) => toMinorUnits(refund.amount, refund.currency))
        ),
        payment.currency
    );

/**
 * A dispute waiting on the shop's evidence, as an attention row, due when the provider's evidence
 * window closes. A payment already refunded says how much, because that refund is what the shop
 * sends as evidence.
 *
 * @param row - the dispute and the refunds of its payment
 */
const disputeRow = ({ dispute, ...payment }: DisputeRow): PaymentAttentionItem => {
    const refunded = refundedForGood(payment);
    return {
        kind: PaymentAttentionKind.dispute_needs_response,
        orderId: String(payment.orderId),
        paymentId: String(payment.paymentId),
        disputeId: dispute.disputeRef,
        amount: padDecimal(dispute.amount, dispute.currency),
        currency: dispute.currency,
        since: dispute.openedAt.toISOString(),
        ...(dispute.evidenceDueBy ? { dueBy: dispute.evidenceDueBy.toISOString() } : {}),
        ...(toMinorUnits(refunded, payment.currency) > NO_MONEY
            ? { alreadyRefunded: refunded }
            : {})
    };
};

/**
 * One page of one kind of problem still recorded on a payment, oldest first, with that kind's
 * total. Each kind has its own source, so a page is exact: nothing is cut after a limit.
 *
 * @param kind - which problem
 * @param pagination - the page asked for
 */
export const listAttention = (
    kind: PaymentAttentionKind,
    pagination: PaginationInput
): Promise<{ items: PaymentAttentionItem[]; meta: PaginatedMeta }> => {
    const page = normalizePagination(pagination);
    const asPage = <TRow>(
        source: Promise<AttentionPage<TRow>>,
        toItem: (row: TRow) => PaymentAttentionItem
    ) =>
        source.then(({ rows, total }) => ({
            items: rows.map((row) => toItem(row)),
            meta: buildPaginatedMeta(page, total)
        }));
    switch (kind) {
        case PaymentAttentionKind.over_refunded: {
            return asPage(paymentRepository.pageOverRefunded(page), overRefundedRow);
        }
        case PaymentAttentionKind.dispute_needs_response: {
            return asPage(paymentRepository.pageDisputes(page), disputeRow);
        }
        case PaymentAttentionKind.refund_exceeds_remaining: {
            return asPage(
                paymentRepository.pageRefundAttention(kind, staleCutoff(), page),
                exceedingRow
            );
        }
        default: {
            return asPage(paymentRepository.pageRefundAttention(kind, staleCutoff(), page), (row) =>
                refundAttention(row, kind)
            );
        }
    }
};

/**
 * How many rows each kind lists: every kind, a zero sent as zero. The navigation badge is their sum.
 */
export const attentionCounts = (): Promise<{ items: PaymentAttentionCount[] }> => {
    const cutoff = staleCutoff();
    return Promise.all(
        Object.values(PaymentAttentionKind).map((kind) =>
            paymentRepository.countAttention(kind, cutoff).then((count) => ({ kind, count }))
        )
    ).then((items) => ({ items }));
};
