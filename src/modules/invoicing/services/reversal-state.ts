/**
 * @module
 * The one read behind what staff may reverse, and the one count of goods credited twice: the
 * document rows, the reversal and the events all take both from here. A refund's units come from
 * the refund, never from its note, which may hold money only.
 *
 * @see docs/modules/invoicing.md#reversing-a-credit-note
 */

import type { OrderDocument as OrderDocumentRow } from '@types';
import { toDecimalString } from '@domain-primitives/money';
import type { DomainEventMap } from '@kernel/events';
import { paymentService } from '@modules/payments';
import { returnService } from '@modules/returns';
import {
    overCreditedProducts,
    reissueAfter,
    reversalRefusalOf,
    type CountedNote,
    type OverCreditedProduct,
    type RefundedGoods,
    type ReissueFacts,
    type ReissueNote,
    type ReversalOrder,
    type ReversalRefusal
} from '../domain';
import type { CreditNoteDocument, InvoiceDocument } from '../model';
import { invoicingRepository } from '../repository';
import { frozenLinesOf, goodsOf, remainderOf } from './figures';

/**
 * The refund whose note is being written. Nothing of it is committed, so no read finds it: it is
 * counted from here, its note last.
 */
export interface RefundBeingWritten {
    refundId: string;
    goods: RefundedGoods | undefined;
    /** `undefined` when the refund got no note. */
    note: CreditNoteDocument | undefined;
}

/** A note that counts toward a double credit, as stored and as the rules read it. */
interface Counted {
    note: CreditNoteDocument;
    read: CountedNote;
}

/** What is read only for an order with a note by hand still standing. */
interface Count {
    /** The stored notes that count, oldest first. */
    counted: Counted[];
    /** The note being written, when there is one. */
    written?: Counted;
    unitsBack: ReadonlyMap<string, number>;
    overCredited: OverCreditedProduct[];
    /** The order's facts for the rule, beside the over-credited products. */
    order: Omit<ReversalOrder, 'overCredited'>;
    /** What the amounts to issue again are worked out from; absent with no live invoice. */
    reissue: ReissueFacts | undefined;
}

/** An order as the reversal rules read it. */
export interface ReversalState {
    liveInvoiceId: string | undefined;
    reversedIds: ReadonlySet<string>;
    /** Absent when no note by hand stands: nothing can be reversed, nor be credited twice. */
    count?: Count;
}

/** What {@link countOf} reads. */
interface Read {
    orderId: string;
    live: InvoiceDocument | null;
    /** The credit notes not reversed, oldest first. */
    notes: readonly CreditNoteDocument[];
    writing: RefundBeingWritten | undefined;
}

/**
 * A note as the amounts to issue again read it.
 * @param note - the stored note
 * @param liveInvoiceId - the order's current invoice
 */
const reissueNoteOf = (
    note: CreditNoteDocument,
    liveInvoiceId: string | undefined
): ReissueNote => ({
    id: String(note._id),
    reason: note.reason,
    refundId: note.refundId,
    onLiveInvoice: String(note.invoiceId) === liveInvoiceId,
    grandTotal: note.grandTotal,
    lines: frozenLinesOf(note)
});

/**
 * The notes that count toward a double credit, as its rules read them: not a correction's, nor a
 * refund's whose refund is not settled.
 *
 * @param read - the order's unreversed notes and the refund being written
 * @param refunds - the settled refunds
 */
const countedNotes = (
    { live, notes, writing }: Read,
    refunds: readonly DomainEventMap['payment.refunded'][]
): Pick<Count, 'counted' | 'written'> => {
    /** Per settled refund, the goods it names, if any. */
    const refunded = new Map<string, RefundedGoods | undefined>(
        refunds.map((refund) => [refund.refundId, refund.goods])
    );
    if (writing) refunded.set(writing.refundId, writing.goods);

    const standing = notes.filter(
        (note) =>
            note.reason !== 'correction' &&
            (note.refundId === undefined || refunded.has(note.refundId))
    );
    /** Titles by product, since a refund names ids only; the oldest note by hand wins. */
    const titles = new Map(
        standing
            .flatMap((note) => (note.refundId === undefined ? goodsOf(note) : []))
            .toReversed()
            .map(({ productId, title }) => [productId, title])
    );
    // A product no note by hand names is left out: it cannot be credited twice.
    const goodsNamed = (named: RefundedGoods | undefined) =>
        (named?.lines ?? []).flatMap(({ productId, quantity }) => {
            const title = titles.get(productId);
            return title === undefined ? [] : [{ productId, title, units: quantity }];
        });
    const countedOf = (note: CreditNoteDocument): Counted => {
        const byHand = note.refundId === undefined;
        const named = note.refundId === undefined ? undefined : refunded.get(note.refundId);
        return {
            note,
            read: {
                id: String(note._id),
                byHand,
                onLiveInvoice: String(note.invoiceId) === String(live?._id),
                namesGoods: byHand ? note.reason === 'return' : named !== undefined,
                // A refund's units are its own: after a correction its note holds money only.
                goods: byHand ? goodsOf(note) : goodsNamed(named)
            }
        };
    };

    return {
        counted: standing.map((note) => countedOf(note)),
        ...(writing?.note ? { written: countedOf(writing.note) } : {})
    };
};

/**
 * Everything the rules need beyond the notes themselves.
 *
 * @param read - the order's live invoice, its unreversed notes and the refund being written
 * @param hasDebitNote - whether a debit note or record stands on the order
 */
const countOf = (read: Read, hasDebitNote: boolean): Promise<Count> => {
    const { orderId, live, notes, writing } = read;
    return Promise.all([
        returnService.unitsBackOf(orderId),
        paymentService.settledRefundPayloads(orderId),
        invoicingRepository.findInvoicesByOrderId(orderId),
        paymentService.moneyBackOn(orderId)
    ]).then(([unitsBack, refunds, invoices, money]) => {
        const { counted, written } = countedNotes(read, refunds);
        const overCredited = overCreditedProducts(
            [...counted, ...(written ? [written] : [])].map((one) => one.read),
            unitsBack
        );
        const liveNotes = notes.filter((note) => String(note.invoiceId) === String(live?._id));
        const noted = new Set(notes.map((note) => note.refundId));
        // The first invoice is what the buyer paid.
        const first = invoices.find((invoice) => invoice.replacesInvoiceId === undefined);

        return {
            counted,
            ...(written ? { written } : {}),
            unitsBack,
            overCredited,
            order: {
                wholeBack: money.whole,
                hasDebitNote,
                // While a refund's note is being written, that note is the one on its way.
                refundWithoutNote: !writing && refunds.some((one) => !noted.has(one.refundId)),
                creditLeft: live !== null && remainderOf(live, liveNotes) !== undefined
            },
            reissue:
                live && first
                    ? {
                          currency: live.currency,
                          first: { taxSummary: first.taxSummary, lines: frozenLinesOf(first) },
                          live: { taxSummary: live.taxSummary, lines: frozenLinesOf(live) },
                          notes: notes.map((note) => reissueNoteOf(note, String(live._id))),
                          refunds,
                          unitsBack,
                          bankKept: money.bankKept
                      }
                    : undefined
        };
    });
};

/**
 * The order as the reversal rules read it, read once for the row, the list, the reversal or an
 * event. The notes, the live invoice and the reversed ids are read first, the returns after them.
 *
 * @param orderId - whose notes, invoices and refunds are read
 * @param writing - the refund whose note is being written, when an event asks
 */
export const reversalStateOf = (
    orderId: string,
    writing?: RefundBeingWritten
): Promise<ReversalState> =>
    Promise.all([
        invoicingRepository.findCreditNotesByOrderId(orderId),
        invoicingRepository.findInvoiceByOrderId(orderId),
        invoicingRepository.findReversedCreditNoteIds(orderId)
    ]).then(([stored, live, reversed]) => {
        const reversedIds = new Set(reversed);
        const state = { liveInvoiceId: live ? String(live._id) : undefined, reversedIds };
        const notes = stored.filter((note) => !reversedIds.has(String(note._id)));
        if (notes.every((note) => note.refundId !== undefined || note.reason === 'correction'))
            return state;

        return countOf({ orderId, live, notes, writing }, reversedIds.size > 0).then((count) => ({
            ...state,
            count
        }));
    });

/**
 * Why a note not reversed yet may not be.
 *
 * @param note - the credit note or credit record
 * @param state - the order
 * @returns `undefined` when it may be reversed
 */
export const refusalIn = (
    note: CreditNoteDocument,
    { liveInvoiceId, count }: ReversalState
): ReversalRefusal | undefined =>
    count
        ? reversalRefusalOf(
              {
                  reason: note.reason,
                  refundId: note.refundId,
                  lines: frozenLinesOf(note),
                  onLiveInvoice: String(note.invoiceId) === liveInvoiceId
              },
              {
                  ...count.order,
                  overCredited: new Set(count.overCredited.map(({ productId }) => productId))
              }
          )
        : 'not-reversible';

/**
 * Whether staff may reverse a credit note now.
 * @param note - the credit note or credit record
 * @param state - the order
 */
export const reversibleIn = (note: CreditNoteDocument, state: ReversalState): boolean =>
    !state.reversedIds.has(String(note._id)) && refusalIn(note, state) === undefined;

/** What a credit note's row says of reversing it. */
type ReversalFields = Pick<
    OrderDocumentRow,
    'reversible' | 'duplicate' | 'issueAgain' | 'issueAgainAmount' | 'accountantFirst'
>;

/**
 * Whether staff may reverse a note, and, where they may, what to tell them before they do.
 *
 * @param note - the credit note or credit record
 * @param state - the order
 */
export const reversalFieldsOf = (
    note: CreditNoteDocument,
    state: ReversalState
): ReversalFields => {
    const facts = state.count?.reissue;
    if (!state.count || !facts || !reversibleIn(note, state)) return { reversible: false };

    const named = new Set(goodsOf(note).map(({ productId }) => productId));
    const units = state.count.overCredited.filter(({ productId }) => named.has(productId));
    const reissue = reissueAfter(reissueNoteOf(note, state.liveInvoiceId), facts);
    return {
        reversible: true,
        ...(units.length > 0 ? { duplicate: { units } } : {}),
        issueAgain: reissue.goods,
        issueAgainAmount: toDecimalString(reissue.amount, facts.currency),
        accountantFirst: reissue.accountantFirst
    };
};
