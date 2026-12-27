/**
 * @module
 * The reads behind `../domain/credited-twice.ts`: whether the refunds returned the whole payment,
 * and whether a refund's note repeats one staff issued by hand.
 *
 * @see docs/modules/invoicing.md#credited-twice
 */

import { padDecimal } from '@domain-primitives/money';
import type { DomainEventMap } from '@kernel/events';
import { paymentService } from '@modules/payments';
import { returnService } from '@modules/returns';
import {
    creditedTwice,
    returnedInFull as compareWithPayment,
    type CountedNote,
    type RefundedGoods,
    type ReturnedInFull
} from '../domain';
import type { CreditNoteDocument } from '../model';
import { invoicingRepository } from '../repository';
import { goodsOf, reversalStateOf, reversibleIn } from './documents';

/** What the double-credit event says about the notes. */
type DoubleCredit = Pick<DomainEventMap['invoicing.credited_twice'], 'notes' | 'units'>;

/**
 * Whether the settled refunds returned the whole payment.
 *
 * @param orderId - whose invoices and settled refunds are compared
 * @param writing - the refund whose note is being written, counted beside the stored ones
 * @returns `no` for an order with no invoice
 */
export const returnedInFull = (
    orderId: string,
    writing?: { refundId: string; amount: string }
): Promise<ReturnedInFull> =>
    Promise.all([
        invoicingRepository.findInvoicesByOrderId(orderId),
        paymentService.settledRefundPayloads(orderId)
    ]).then(([invoices, refunds]) => {
        // The first invoice is what the buyer paid: a payment of another amount is refused.
        const paid = invoices.find((invoice) => invoice.replacesInvoiceId === undefined);
        return paid ? compareWithPayment(writing ? [...refunds, writing] : refunds, paid) : 'no';
    });

/**
 * What the to-do says when the refund's note just written repeats a note by hand.
 *
 * @param orderId - whose earlier notes and returns are read
 * @param issued - the note just written, passed in: its transaction has not committed yet
 * @param goods - the goods the refund names, when it names any
 * @returns `undefined` when the new note is in neither rule
 */
export const doubleCreditOf = (
    orderId: string,
    issued: CreditNoteDocument,
    goods: RefundedGoods | undefined
): Promise<DoubleCredit | undefined> =>
    invoicingRepository.findCreditNotesByOrderId(orderId).then((stored) => {
        const notes = stored.filter((note) => note.reason !== 'correction');
        // With no note by hand neither rule can hold, so nothing else is read.
        if (notes.every((note) => note.refundId !== undefined)) return undefined;

        return Promise.all([
            reversalStateOf(orderId),
            paymentService.settledRefundPayloads(orderId),
            returnService.unitsBackOf(orderId)
        ]).then(([state, refunds, unitsBack]) => {
            /** Per settled refund, the goods it names, if any. */
            const refunded = new Map(refunds.map((refund) => [refund.refundId, refund.goods]));
            // A reversed note no longer counts, nor a refund's note whose refund is not settled.
            const counted = notes.filter(
                (note) =>
                    !state.reversedIds.has(String(note._id)) &&
                    (note.refundId === undefined || refunded.has(note.refundId))
            );
            /** Titles by product, since a refund names ids only; the oldest note by hand wins. */
            const titles = new Map(
                counted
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
            const read = (
                note: CreditNoteDocument,
                named: RefundedGoods | undefined
            ): CountedNote => {
                const byHand = note.refundId === undefined;
                return {
                    id: String(note._id),
                    byHand,
                    onLiveInvoice: String(note.invoiceId) === state.liveInvoiceId,
                    namesGoods: byHand ? note.reason === 'return' : named !== undefined,
                    // A refund's units are its own: after a correction its note holds money only.
                    goods: byHand ? goodsOf(note) : goodsNamed(named)
                };
            };

            const found = creditedTwice(
                counted.map((note) =>
                    read(
                        note,
                        note.refundId === undefined ? undefined : refunded.get(note.refundId)
                    )
                ),
                read(issued, goods),
                unitsBack
            );
            if (!found) return undefined;

            const part = new Set(found.notes);
            return {
                notes: [...counted, issued]
                    .filter((note) => part.has(String(note._id)))
                    .map((note) => ({
                        number: note.number,
                        issuedAt: note.issuedAt.toISOString(),
                        total: padDecimal(note.grandTotal, note.currency),
                        byHand: note.refundId === undefined,
                        reversible: reversibleIn(note, state)
                    })),
                units: found.units.map(({ title, credited, back }) => ({ title, credited, back }))
            };
        });
    });

/**
 * The notes by hand that stand on the current invoice, for a short refund's to-do.
 *
 * @param orderId - whose notes are listed
 * @param standing - with the whole payment back, nothing is left to reverse
 * @returns oldest first; empty when there are none
 */
export const byHandNotesOf = (
    orderId: string,
    standing: ReturnedInFull
): Promise<DomainEventMap['invoicing.credit_note_short']['byHandNotes']> =>
    Promise.all([
        invoicingRepository.findCreditNotesByOrderId(orderId),
        reversalStateOf(orderId)
    ]).then(([notes, state]) =>
        notes
            .filter(
                (note) =>
                    note.refundId === undefined &&
                    String(note.invoiceId) === state.liveInvoiceId &&
                    !state.reversedIds.has(String(note._id))
            )
            .map((note) => ({
                number: note.number,
                total: padDecimal(note.grandTotal, note.currency),
                reversible: standing === 'no' && reversibleIn(note, state)
            }))
    );
