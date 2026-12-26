/**
 * @module
 * Which credit notes staff may reverse with a debit note. Only a note that took an amount back with
 * no product behind it: goodwill, or a note with no goods. A note for returned goods is never
 * reversed, even when all of it spilled and no line names a product. Its goods lines retag with a
 * category fix, its spill lines stay behind and block it. A refund-backed note's money went back to
 * the buyer, and a correction's cancelling note belongs to an invoice already gone.
 *
 * @see docs/modules/invoicing.md#reversing-a-credit-note
 */

/** The facts of a credit note the rule reads. */
export interface ReversibleNote {
    reason: string;
    refundId?: string | undefined;
    lines: readonly { productId?: unknown }[];
}

/**
 * @param note - the credit note, or credit record
 * @returns whether staff may reverse it, once it is on the live invoice and not reversed yet
 */
export const isReversibleNote = (note: ReversibleNote): boolean =>
    note.reason !== 'correction' &&
    note.reason !== 'return' &&
    note.refundId === undefined &&
    note.lines.every((line) => line.productId === undefined);
