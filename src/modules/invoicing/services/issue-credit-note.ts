/**
 * @module
 * Freezing a credit note off a refund — `module.ts`'s `PAYMENT_REFUNDED` listener's whole job. One
 * credit note per REFUND: a full refund mirrors the ORIGINAL invoice's lines and totals wholesale,
 * a partial one carries only the refunded share (see `../domain/credit-shares.ts`), so an order refunded
 * in parts ends up with a credit note per part.
 *
 * @see docs/modules/invoicing.md#issuing-a-document
 */

import { Types, type ClientSession } from 'mongoose';
import { NO_MONEY, subtractMoney, toDecimalString, toMinorUnits } from '@domain-primitives/money';
import { withTransaction } from '@infrastructure/runtime/database';
import { enqueueOutboxEvent, nudgeOutbox } from '@kernel/outbox';
import { orderService } from '@modules/orders';
import { paymentService } from '@modules/payments';
import { translator } from '@infrastructure/i18n';
import { invoicingRepository } from '../repository';
import { findInvoiceForOrder } from './issue-invoice';
import { allocateCreditSideNumber, readWinner } from './numbering';
import { creditShares, returnedUnitsOf, roomPerRow, type RefundedGoods } from '../domain';
import { INVOICING_CREDIT_NOTE_SHORT, INVOICING_CREDITED_TWICE } from '../events';
import { byHandNotesOf, doubleCreditOf, returnedInFull } from './credited-twice';
import { creditHeader, buyerOfInvoice } from './credit-header';
import { announceStampOutsideSdi, creditTerms } from './document-terms';
import {
    creditableOf,
    figuresOfParts,
    frozenLinesOf,
    countingUnitsReturned,
    mirrorOf,
    remainderOf,
    type DocumentFigures
} from './figures';
import type { CreditNoteDocument, CreditNoteReason, InvoiceDocument } from '../model';

/** What a credit-side document is issued for: a settled refund, or staff's own decision. */
export interface CreditInput {
    orderId: string;
    reason: CreditNoteReason;
    /** The gross amount asked for, a decimal in the invoice's currency. */
    amount: string;
    /** Whether the refund is the whole payment: the one case that credits what is left. */
    full: boolean;
    /** The goods and delivery it pays back, when it pays for specific ones — see `../domain/credit-shares.ts`. */
    goods?: RefundedGoods;
    /** The `payments` refund this is for; absent when staff issue the note with no money moving. */
    refundId?: string;
    paymentId?: string;
    /** Staff's own request: more than the invoice has left is refused, not capped. */
    exact?: boolean;
}

/** A staff-issued credit asked for more than the invoice has left per VAT row. */
export class CreditOverRoomError extends Error {}

/** A staff-issued credit asked for more units of a product than the invoice has left. */
export class CreditOverUnitsError extends Error {}

/** The refund a credit note is issued for — `PAYMENT_REFUNDED`'s payload, as this module needs it. */
export type RefundedInput = Omit<CreditInput, 'reason' | 'refundId' | 'paymentId'> &
    Required<Pick<CreditInput, 'refundId' | 'paymentId'>>;

/** The figures a credit document is issued with, and what the request asked beyond them. */
interface Credit {
    figures: DocumentFigures;
    /** Gross the request asked for that no row had room for. */
    uncovered: string;
}

/**
 * Whether the request returns more units of a product than the invoice has left: the units on its
 * lines, less what earlier credit notes took back, summed over every line of the request.
 *
 * @param invoice - the invoice being credited
 * @param goods - the returned goods asked for
 * @param notes - the credit notes already issued against the invoice
 */
const asksMoreUnitsThanLeft = (
    invoice: { lines: readonly { productId?: unknown; quantity: number }[] },
    goods: readonly { productId: string; quantity: number }[],
    notes: readonly CreditNoteDocument[]
): boolean => {
    const taken = returnedUnitsOf(notes.map((note) => ({ lines: frozenLinesOf(note) })));
    const asked = new Map<string, number>();
    for (const { productId, quantity } of goods)
        asked.set(productId, (asked.get(productId) ?? 0) + quantity);
    return [...asked].some(([productId, units]) => {
        const invoiced = invoice.lines
            .filter((line) => String(line.productId) === productId)
            .reduce((sum, line) => sum + line.quantity, 0);
        return units > invoiced - (taken.get(productId) ?? 0);
    });
};

/**
 * Work out what a credit document carries, inside what each VAT row of the invoice still has.
 *
 * @param invoice - the invoice being reversed
 * @param notes - the credit documents already issued against it
 * @param input - what is asked for
 * @returns the figures, or `undefined` when the invoice has nothing left (or the request nothing to credit)
 */
const creditOf = (
    invoice: InvoiceDocument,
    notes: readonly CreditNoteDocument[],
    input: CreditInput
): Credit | undefined => {
    const { currency } = invoice;
    if (input.full) {
        const left =
            notes.length === 0 ? { figures: mirrorOf(invoice) } : remainderOf(invoice, notes);
        return left
            ? {
                  figures: countingUnitsReturned(left.figures),
                  uncovered: toDecimalString(NO_MONEY, currency)
              }
            : undefined;
    }

    const room = roomPerRow(
        invoice.taxSummary,
        notes.map((note) => note.taxSummary),
        currency
    );
    const split = creditShares(
        creditableOf(invoice),
        input.amount,
        translator(invoice.locale)('invoicing.document.partial-refund-line'),
        room,
        input.goods
    );
    // A note worth nothing is not issued: a line at zero alone records units, it credits no money.
    const figures = figuresOfParts(split, currency);
    if (toMinorUnits(figures.grandTotal, currency) === NO_MONEY) return undefined;
    return { figures, uncovered: toDecimalString(split.uncovered, currency) };
};

/**
 * Records `credit_note_issued` on the order's timeline, in the credit note's own transaction.
 * @param orderId - the order the credit note belongs to
 * @param note - the credit note just inserted
 * @param refundId - the refund it reverses, when there is one
 * @param session - the issuing transaction
 * @returns the same credit note, for the caller's chain
 */
const appendIssuedRow = (
    orderId: Types.ObjectId,
    note: CreditNoteDocument,
    refundId: string | undefined,
    session: ClientSession
): Promise<CreditNoteDocument> =>
    orderService
        .appendTimeline(
            String(orderId),
            {
                type: 'credit_note_issued',
                data: {
                    creditNoteId: String(note._id),
                    number: note.number,
                    ...(refundId === undefined ? {} : { refundId })
                }
            },
            session
        )
        .then(() => note);

/**
 * Tells staff what a refund's credit note got wrong, at most one of two: that it repeats a note
 * issued by hand, else that it stopped short (`credited` of zero: no note was written). Neither once
 * the refunds are exactly the whole payment. A note by hand says nothing.
 *
 * @see docs/modules/invoicing.md#credited-twice
 */
const announceRefund = async (
    input: CreditInput,
    credit: Credit | undefined,
    note: CreditNoteDocument | undefined,
    currency: string,
    session: ClientSession
): Promise<void> => {
    const { orderId, refundId, paymentId, amount, goods } = input;
    if (refundId === undefined || paymentId === undefined) return;
    const standing = await returnedInFull(orderId, { refundId, amount });
    if (standing === 'exactly') return;

    const uncovered = toMinorUnits(credit?.uncovered ?? amount, currency);
    const doubled =
        note && standing === 'no'
            ? await doubleCreditOf(orderId, { refundId, goods, note })
            : undefined;
    if (doubled) {
        await enqueueOutboxEvent(
            INVOICING_CREDITED_TWICE,
            {
                orderId,
                currency,
                ...doubled,
                ...(uncovered > NO_MONEY ? { uncovered: toDecimalString(uncovered, currency) } : {})
            },
            orderId,
            session
        );
        return;
    }

    if (uncovered <= NO_MONEY) return;
    const asked = toMinorUnits(amount, currency);
    await enqueueOutboxEvent(
        INVOICING_CREDIT_NOTE_SHORT,
        {
            orderId,
            paymentId,
            refundId,
            asked: toDecimalString(asked, currency),
            credited: toDecimalString(subtractMoney(asked, uncovered), currency),
            uncovered: toDecimalString(uncovered, currency),
            currency,
            byHandNotes: await byHandNotesOf(orderId, standing, { refundId, goods, note })
        },
        orderId,
        session
    );
};

/**
 * The unit of work: confirm the invoice is still the order's LIVE one, size the credit inside what
 * each row has left, number and insert it, and leave the timeline row.
 *
 * Checked in the transaction, with its session: a correction of the buyer cancels the invoice and
 * issues a new one in a transaction that writes the same counter, so the two conflict and the loser
 * runs again. A credit that finds its invoice cancelled throws, and the outbox retries the event
 * against the new invoice. Without this, the note would point at a cancelled invoice and credit
 * money the new one still carries.
 *
 * @param invoice - the invoice read before the transaction
 * @param input - what is asked for
 * @param ids - the document's pre-allocated `_id` and issue instant
 * @param session - the issuing transaction
 * @returns the note, or `undefined` when nothing could be credited
 * @throws {Error} when `invoice` is no longer the order's live invoice
 */
const issueWithin = async (
    invoice: InvoiceDocument,
    input: CreditInput,
    ids: { _id: Types.ObjectId; issuedAt: Date },
    session: ClientSession
): Promise<CreditNoteDocument | undefined> => {
    const live = await invoicingRepository.findInvoiceByOrderId(String(invoice.orderId), session);
    if (!live?._id.equals(invoice._id))
        throw new Error(`Invoice ${invoice.number} is no longer the live invoice of its order`);

    // A redelivered refund finds its own note, which already used up its room: it is not short.
    const already =
        input.refundId === undefined
            ? null
            : await invoicingRepository.findCreditNoteByRefundId(input.refundId, session);
    if (already) return already;

    const notes = await invoicingRepository.findCreditNotesByInvoiceId(invoice._id, session);
    // Units are counted while saving, before the money. Two savings collide on the note's number
    // (`numbering.ts`: the yearly counter for an invoice, `returnSequence` for a sale record) and the
    // loser's whole callback runs again, reads included. Limit: an invoice's two requests on either
    // side of New Year's midnight take two years' counters, so they do not collide.
    if (input.exact && input.goods && asksMoreUnitsThanLeft(invoice, input.goods.lines, notes))
        throw new CreditOverUnitsError(`Invoice ${invoice.number} has fewer units left than asked`);
    const credit = creditOf(invoice, notes, input);
    if (input.exact && (!credit || toMinorUnits(credit.uncovered, invoice.currency) > NO_MONEY))
        throw new CreditOverRoomError(`Invoice ${invoice.number} has less left than asked`);
    if (!credit) {
        await announceRefund(input, credit, undefined, invoice.currency, session);
        return undefined;
    }

    const { figures } = credit;
    const numbered = await allocateCreditSideNumber(invoice, ids.issuedAt, session);
    const terms = await creditTerms(invoice, figures, numbered.kind, ids.issuedAt);
    const note = await invoicingRepository.insertCreditNote(
        {
            ...ids,
            ...creditHeader(invoice, ids._id),
            ...numbered,
            reason: input.reason,
            ...(input.refundId === undefined ? {} : { refundId: input.refundId }),
            ...figures,
            ...terms
        },
        session
    );
    await announceRefund(input, credit, note, invoice.currency, session);
    await announceStampOutsideSdi(
        {
            orderId: String(invoice.orderId),
            id: String(note._id),
            number: note.number,
            kind: 'credit_note',
            stampDuty: note.stampDuty
        },
        buyerOfInvoice(invoice)?.country,
        session
    );
    return appendIssuedRow(invoice.orderId, note, input.refundId, session);
};

/**
 * Freeze and number a credit document for one request against the invoice already issued on the
 * order, inside what each VAT row has left. A no-op — `undefined`, never a throw — when no invoice
 * exists to correct: that is right when the money never paid for a sale (a late payment on a canceled
 * order, an amount mismatch), since no supply means no document (VAT Directive Art. 2(1)(a), 65). An
 * invoice event that died is revived by `creditSettledRefunds`, so the skip loses nothing.
 *
 * Number and document are written in one transaction, so a lost race (the same refund credited
 * twice) aborts it and gives the number back.
 *
 * @param input - what is asked for
 * @returns the document just issued (or the one this refund already had), or `undefined` when there
 *   was no invoice to credit or nothing to credit
 * @throws {Error} when a correction of the buyer cancelled the invoice between the read and the
 *   write: the outbox retries the event, and the retry credits the new live invoice
 * @internal Freezes a numbered legal document from the amounts it is given: only this module's `payment.refunded` listener and the staff route may call it, so it is not on `invoicingService`.
 */
export const issueCredit = (input: CreditInput): Promise<CreditNoteDocument | undefined> =>
    findInvoiceForOrder(input.orderId).then((invoice) => {
        if (!invoice) return undefined;
        // The document's _id is minted before the transaction: the driver may re-run it, and a
        // retry must reuse the id. One instant for the number's year and the stored date, too.
        const ids = { _id: new Types.ObjectId(), issuedAt: new Date() };
        return withTransaction((session) => issueWithin(invoice, input, ids, session))
            .then((note) => {
                // The event goes out now, not at the next sweep.
                nudgeOutbox();
                return note;
            })
            .catch(
                readWinner(() =>
                    input.refundId === undefined
                        ? Promise.resolve(null)
                        : invoicingRepository.findCreditNoteByRefundId(input.refundId)
                )
            );
    });

/**
 * Freezes and numbers the credit document for one settled refund.
 * @param input - the refund that was just settled
 * @internal Only this module's `payment.refunded` listener may call it.
 */
export const issueCreditNote = (input: RefundedInput): Promise<CreditNoteDocument | undefined> =>
    issueCredit({ ...input, reason: 'refund' });

/**
 * Every credit note for one order, oldest first — `GET /orders/{id}/credit-notes`'s read. Empty for
 * an order never refunded (or with no invoice to reverse).
 * @param orderId - the order to look up
 */
export const findCreditNotesForOrder = (orderId: string): Promise<CreditNoteDocument[]> =>
    invoicingRepository.findCreditNotesByOrderId(orderId);

/**
 * One credit note within an order, or `null` — `GET /orders/{id}/credit-notes/{creditNoteId}`'s
 * read. A credit note belonging to another order is `null` too.
 * @param orderId - the order it must belong to
 */
export const findCreditNoteForOrderById = (
    orderId: string,
    creditNoteId: string
): Promise<CreditNoteDocument | null> =>
    invoicingRepository.findCreditNoteById(orderId, creditNoteId);

/**
 * Issue the credit notes for every refund that settled before the invoice existed: the catch-up
 * after a revived invoice event. One note per refund, oldest first; a refund that already has its
 * note is returned as is (`refundId` is unique), so a repeat issues nothing new.
 *
 * @param orderId - the order whose invoice was just issued
 */
export const creditSettledRefunds = (orderId: string): Promise<void> =>
    paymentService.settledRefundPayloads(orderId).then(async (payloads) => {
        // Sequential on purpose: credit note numbers are allocated in order, oldest refund first.
        for (const { refundId, paymentId, amount, full, goods } of payloads)
            await issueCreditNote({
                orderId,
                refundId,
                paymentId,
                amount,
                full,
                ...(goods ? { goods } : {})
            });
    });
