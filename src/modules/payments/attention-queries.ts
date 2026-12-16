/**
 * @module
 * The Mongo stages behind each kind of the staff attention list, so a page and its total come from
 * the same filter and nothing is cut after a limit. A kind that the domain answers per record
 * (`exceedsRemaining`, `isReconcilable`) is restated here as an aggregation expression over the
 * stored amounts; the integration tests pin the two readings together.
 *
 * @see docs/modules/payments-staff-and-retention.md#the-attention-list
 */

import type { PipelineStage } from 'mongoose';
import { DisputeStatus, PaymentAttentionKind, RefundFailureReason, RefundStatus } from '@types';
import { FINAL_REFUND_FAILURES, MANUAL_PROVIDER, OPEN_REFUND_STATUSES } from './domain';

/** The kinds backed by one open refund record. */
export type RefundAttentionKind = Exclude<
    PaymentAttentionKind,
    typeof PaymentAttentionKind.over_refunded | typeof PaymentAttentionKind.dispute_needs_response
>;

/**
 * The `$match` fields that pick one attention kind out of the unwound refund records.
 * A record the provider reported failed (`reversedAt`) is a refusal unless it had settled first.
 * Without a kind (the manual read), a record the provider reported failed is left out.
 *
 * @param refusal - `final` keeps only refusals that end the retrying (a refund the provider
 *   reported failed before it settled counts, whatever the reason), `not-final` leaves them out,
 *   `reversed` keeps only refunds the provider took back AFTER settling them
 */
const refusalMatch = (
    refusal: 'final' | 'not-final' | 'reversed' | undefined
): Record<string, unknown> => {
    if (refusal === 'reversed') return { 'refunds.reversedAfterSettling': true };
    if (refusal === 'final')
        return {
            'refunds.reversedAfterSettling': { $exists: false },
            $or: [
                { 'refunds.failureReason': { $in: [...FINAL_REFUND_FAILURES] } },
                { 'refunds.reversedAt': { $exists: true } }
            ]
        };
    return {
        'refunds.reversedAt': { $exists: false },
        ...(refusal === 'not-final'
            ? {
                  // `canceled` stays out here too: this key replaces the caller's own canceled filter.
                  'refunds.failureReason': {
                      $nin: [...FINAL_REFUND_FAILURES, RefundFailureReason.canceled]
                  }
              }
            : {})
    };
};

/** The open refund statuses as a mutable list, for `$in`. */
const OPEN_STATUSES = [...OPEN_REFUND_STATUSES];

/** `isOpenRefund` over a refund expression (`'$$r'`, `'$refunds'`). */
const openRefund = (refund: string) => ({
    $and: [
        { $in: [`${refund}.status`, OPEN_STATUSES] },
        { $ne: [`${refund}.failureReason`, RefundFailureReason.canceled] }
    ]
});

/** The domain's `mayHaveMoved` over a refund expression: settled or holding a provider id, and not reversed. */
const movedRefund = (refund: string) => ({
    $and: [
        { $eq: [{ $type: `${refund}.reversedAt` }, 'missing'] },
        {
            $or: [
                { $eq: [`${refund}.status`, RefundStatus.succeeded] },
                { $ne: [{ $type: `${refund}.providerRefundRef` }, 'missing'] }
            ]
        }
    ]
});

/** What the payment's refunds that moved add up to, as `_moved`: the part of `exceedsBy` no one record owns. */
const WITH_MOVED: PipelineStage = {
    $addFields: {
        _moved: {
            $sum: {
                $map: {
                    input: { $filter: { input: '$refunds', as: 'r', cond: movedRefund('$$r') } },
                    as: 'r',
                    in: '$$r.amount'
                }
            }
        }
    }
};

/** The money past what was paid once this unsent open refund is counted (`exceedsBy`'s sum, before the subtraction). */
const withRefund = (refund: string) => ({ $add: ['$_moved', `${refund}.amount`] });

/** The domain's `exceedsRemaining` over a refund expression; needs {@link WITH_MOVED} before it. */
const exceedsRemaining = (refund: string) => ({
    $and: [
        openRefund(refund),
        { $not: [movedRefund(refund)] },
        { $gt: [withRefund(refund), '$amount'] }
    ]
});

/** Whether the payment's refunds went past what was paid, as an `$expr` body. */
const refundedPastPaid = { $gt: ['$amountRefunded', '$amount'] };

/** The excess of refunds over what was paid. */
const EXCESS = { $subtract: ['$amountRefunded', '$amount'] };

/** The domain's `isReconcilable` over the stored row: past what was paid by more than staff covered. */
export const RECONCILABLE = {
    $and: [
        refundedPastPaid,
        {
            $or: [
                { $eq: [{ $type: '$reconciledAmount' }, 'missing'] },
                { $lt: ['$reconciledAmount', EXCESS] }
            ]
        }
    ]
};

/** Which refusals each refund-backed kind keeps, as `refusalMatch` reads them. */
const REFUSAL_OF: Record<RefundAttentionKind, Parameters<typeof refusalMatch>[0]> = {
    [PaymentAttentionKind.stale_refund]: 'not-final',
    [PaymentAttentionKind.refused_refund]: 'final',
    [PaymentAttentionKind.reversed_refund]: 'reversed',
    [PaymentAttentionKind.manual_refund_owed]: undefined,
    [PaymentAttentionKind.refund_exceeds_remaining]: undefined
};

/**
 * The records of one refund-backed kind, one per row, before any ordering.
 *
 * @param kind - which problem
 * @param openBefore - a provider refund open since this instant counts as stale
 */
export const refundAttentionStages = (
    kind: RefundAttentionKind,
    openBefore: Date
): PipelineStage[] => {
    const manual = kind === PaymentAttentionKind.manual_refund_owed;
    const exceeding = kind === PaymentAttentionKind.refund_exceeds_remaining;
    // A refund shown as exceeding is not also shown as stale or refused.
    const dedupe =
        kind === PaymentAttentionKind.stale_refund || kind === PaymentAttentionKind.refused_refund;
    return [
        {
            $match: {
                provider: manual ? MANUAL_PROVIDER : { $ne: MANUAL_PROVIDER },
                // First, so the compound index on `refunds.status` serves the scan.
                'refunds.status': { $in: OPEN_STATUSES },
                ...(exceeding ? { $expr: refundedPastPaid } : {})
            }
        },
        ...(exceeding || dedupe ? [WITH_MOVED] : []),
        { $unwind: '$refunds' },
        {
            $match: {
                'refunds.status': { $in: OPEN_STATUSES },
                ...(kind === PaymentAttentionKind.stale_refund
                    ? { 'refunds.createdAt': { $lte: openBefore } }
                    : {}),
                // A canceled record is closed: it needs nobody, whichever kind is asked for.
                'refunds.failureReason': { $ne: RefundFailureReason.canceled },
                ...(exceeding ? {} : refusalMatch(REFUSAL_OF[kind])),
                ...(exceeding ? { $expr: exceedsRemaining('$refunds') } : {}),
                ...(dedupe ? { $expr: { $not: [exceedsRemaining('$refunds')] } } : {})
            }
        }
    ];
};

/** What orders a refund-backed kind: when its problem began, oldest first. */
export const refundAttentionSort = (kind: RefundAttentionKind): PipelineStage.Sort => ({
    $sort: {
        // A reversed refund is a problem from the day it bounced, not from the day it was opened.
        [kind === PaymentAttentionKind.reversed_refund
            ? 'refunds.reversedAt'
            : 'refunds.createdAt']: 1,
        'refunds._id': 1,
        _id: 1
    }
});

/** What a refund-backed row keeps; a refund held as exceeding also says by how much. */
export const refundAttentionProject = (kind: RefundAttentionKind): PipelineStage.Project => ({
    $project: {
        _id: 0,
        paymentId: '$_id',
        orderId: 1,
        provider: 1,
        refund: '$refunds',
        ...(kind === PaymentAttentionKind.refund_exceeds_remaining
            ? { exceedsBy: { $subtract: [withRefund('$refunds'), '$amount'] } }
            : {})
    }
});

/**
 * Payments refunded past what was paid that staff have not reconciled, and none holds an open
 * refund shown as exceeding what is left (that payment shows the refund instead). `since` is the
 * latest settled refund.
 */
export const OVER_REFUNDED_STAGES: PipelineStage[] = [
    {
        $match: {
            // First, so the compound index on `refunds.status` serves the scan: only a payment that settled something can be past what was paid.
            'refunds.status': RefundStatus.succeeded,
            $expr: RECONCILABLE
        }
    },
    WITH_MOVED,
    {
        $match: {
            $expr: {
                $not: [
                    {
                        $and: [
                            { $ne: ['$provider', MANUAL_PROVIDER] },
                            {
                                $anyElementTrue: {
                                    $map: {
                                        input: '$refunds',
                                        as: 'r',
                                        in: exceedsRemaining('$$r')
                                    }
                                }
                            }
                        ]
                    }
                ]
            }
        }
    },
    {
        $addFields: {
            since: {
                $max: {
                    $map: {
                        input: {
                            $filter: {
                                input: '$refunds',
                                as: 'r',
                                cond: { $eq: ['$$r.status', RefundStatus.succeeded] }
                            }
                        },
                        as: 'r',
                        in: { $ifNull: ['$$r.settledAt', '$$r.createdAt'] }
                    }
                }
            }
        }
    }
];

/** Oldest first. */
export const OVER_REFUNDED_SORT: PipelineStage.Sort = { $sort: { since: 1, _id: 1 } };

/** What an over-refunded row keeps. */
export const OVER_REFUNDED_PROJECT: PipelineStage.Project = {
    $project: {
        _id: 0,
        paymentId: '$_id',
        orderId: 1,
        currency: 1,
        amount: 1,
        amountRefunded: 1,
        since: 1
    }
};

/** One row per dispute the shop has to answer. */
export const DISPUTE_STAGES: PipelineStage[] = [
    // First, so the `disputes.status` index serves the scan.
    { $match: { 'disputes.status': DisputeStatus.needs_response } },
    { $unwind: '$disputes' },
    { $match: { 'disputes.status': DisputeStatus.needs_response } }
];

/** Oldest first. */
export const DISPUTE_SORT: PipelineStage.Sort = {
    $sort: { 'disputes.openedAt': 1, 'disputes.disputeRef': 1, _id: 1 }
};

/** What a dispute row keeps: the refunds say how much of it was already given back. */
export const DISPUTE_PROJECT: PipelineStage.Project = {
    $project: {
        _id: 0,
        paymentId: '$_id',
        orderId: 1,
        currency: 1,
        refunds: 1,
        dispute: '$disputes'
    }
};
