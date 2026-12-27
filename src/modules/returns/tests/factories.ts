/**
 * @module
 * Return fixtures for tests. Rows written past the service: a bare one for a test that counts
 * returns by status and age, and one with lines for a test that reads which units came back.
 */

import { Types } from 'mongoose';
import { returnModel } from '../model';
import { DAY_MS } from '@domain-primitives/time';
import type { ReturnKind, ReturnReason, ReturnRemedy, ReturnStatus } from '../domain';

/** The few fields a count by status and age reads. */
export interface BareReturn {
    /** The return's state. */
    status: 'requested' | 'approved';
    /** The reason given for it. */
    reason: string;
    /** How long ago it was opened. */
    daysAgo: number;
    /** A proof of sending is recorded on it. */
    proof?: true;
}

/**
 * Insert returns that carry only what a count reads. Bypasses validation on purpose: the lines,
 * the order and the money are not under test.
 *
 * @param rows - the returns to write
 */
export const insertBareReturns = (rows: readonly BareReturn[]): Promise<unknown> =>
    returnModel.collection.insertMany(
        rows.map(({ status, reason, daysAgo, proof }) => {
            const opened = new Date(Date.now() - daysAgo * DAY_MS);
            return {
                status,
                kind: 'return',
                reason,
                createdAt: opened,
                requestedAt: opened,
                decidedAt: opened,
                ...(proof ? { proofOfSendingAt: opened } : {})
            };
        })
    );

/** What {@link insertSettledReturn} writes: the lines and the facts that decide which units are back. */
export interface SettledReturn {
    /** The order it is about. */
    orderId: string;
    /** The goods it carries. */
    lines: readonly { productId: string; quantity: number }[];
    /** `return` unless it is the canceled remainder of an unshipped order. */
    kind?: ReturnKind;
    /** `received` unless the test is about a return whose goods are not back. */
    status?: ReturnStatus;
    /** What staff gave when the goods arrived. */
    remedy?: ReturnRemedy;
    /** `withdrawal` unless named. */
    reason?: ReturnReason;
    /** The date on the proof of sending, when one is recorded. */
    proofOfSendingAt?: Date;
    /** Staff opened the refund with that proof. */
    refundOnProof?: boolean;
}

/**
 * Insert one return as the accounting of an order's units reads it, past the service and its
 * checks: the money, the deadlines and the order itself are not under test.
 *
 * @param row - the lines and the facts about them
 */
export const insertSettledReturn = ({
    orderId,
    lines,
    kind = 'return',
    status = 'received',
    reason = 'withdrawal',
    ...rest
}: SettledReturn): Promise<unknown> =>
    returnModel.collection.insertOne({
        orderId: new Types.ObjectId(orderId),
        currency: 'EUR',
        kind,
        status,
        reason,
        lines: lines.map(({ productId, quantity }) => ({
            productId: new Types.ObjectId(productId),
            quantity
        })),
        createdAt: new Date(),
        ...rest
    });
