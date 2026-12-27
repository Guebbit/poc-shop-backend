/**
 * @module
 * Which credit notes staff may reverse with a debit note. Goodwill, or a note with no goods: an
 * amount taken back with no product behind it. A note for returned goods only as a duplicate, when
 * a refund credited the same goods too: a spill line of it would stay behind a category fix. And no
 * note once the whole payment is back, or while a refund's own note is still on its way. A
 * refund-backed note's money went back to the buyer, and a correction's cancelling note belongs to
 * an invoice already gone.
 *
 * @see docs/modules/invoicing.md#reversing-a-credit-note
 */

/** The facts of a credit note the rule reads. */
export interface ReversibleNote {
    reason: string;
    refundId?: string | undefined;
    lines: readonly { productId?: string | undefined }[];
}

/** The facts of the note's order the rule reads. */
export interface ReversalOrder {
    /** Products credited by hand and by refunds in more units than came back. */
    overCredited: ReadonlySet<string>;
    /** The refunds returned the whole payment, settled or not. */
    wholeBack: boolean;
    /** A debit note or record stands on the order. */
    hasDebitNote: boolean;
    /** A settled refund has no note. */
    refundWithoutNote: boolean;
    /** The live invoice has something left to credit. */
    creditLeft: boolean;
}

/** Why a note may not be reversed. */
export type ReversalRefusal = 'not-reversible' | 'whole-payment-back' | 'refund-on-its-way';

/**
 * @param note - the credit note, or credit record
 * @returns whether it is the kind staff may reverse whatever the order says: goodwill, or no goods
 */
export const isReversibleNote = (note: ReversibleNote): boolean =>
    note.reason !== 'correction' &&
    note.reason !== 'return' &&
    note.refundId === undefined &&
    note.lines.every((line) => line.productId === undefined);

/**
 * Whether the note credits goods by hand that a refund credited too.
 * @param note - the credit note, or credit record
 * @param overCredited - the order's over-credited products
 */
const isDuplicate = (note: ReversibleNote, overCredited: ReadonlySet<string>): boolean =>
    note.reason === 'return' &&
    note.refundId === undefined &&
    note.lines.some(({ productId }) => productId !== undefined && overCredited.has(productId));

/**
 * The whole rule for a note not reversed yet.
 *
 * @param note - the credit note, or credit record, and whether it stands on the live invoice
 * @param order - what the order says
 * @returns why it may not be reversed, or `undefined` when it may
 */
export const reversalRefusalOf = (
    note: ReversibleNote & { onLiveInvoice: boolean },
    order: ReversalOrder
): ReversalRefusal | undefined => {
    if (!note.onLiveInvoice || (!isReversibleNote(note) && !isDuplicate(note, order.overCredited)))
        return 'not-reversible';
    if (order.wholeBack) return 'whole-payment-back';
    // Only until the first debit note: a refund that found the invoice empty gets no note, ever,
    // and a reversal gives the invoice room again.
    return !order.hasDebitNote && order.refundWithoutNote && order.creditLeft
        ? 'refund-on-its-way'
        : undefined;
};
