/**
 * @module
 * Cancelling an invoice and issuing it again — for a buyer whose details staff corrected
 * (`module.ts`'s `order.billing_corrected` listener), or for a line whose VAT category staff fixed
 * (`fixLineCategory`). No money moves: the credit note and the new invoice carry the same figures
 * (the fix moves a line between VAT rows, its gross unchanged), so the books net to zero (VAT
 * Directive Art. 219: a change to an invoice is a new document that points back to the old one).
 *
 * What is cancelled is what is still invoiced: the invoice minus the credit notes already issued
 * for it (`./figures.ts#remainderOf`), so a partly refunded order is never credited twice. Nothing
 * left means nothing issued. A reissue that carries an adjustment line tells staff to have it checked.
 *
 * One transaction: credit note, the old invoice's flip to `corrected`, the new invoice and the
 * order's timeline row all commit or none does, so the gap-free series lose no number. A redelivered
 * event is a no-op through the credit note's `correctionKey` (the outbox event's id).
 *
 * @see docs/modules/invoicing.md#correcting-the-buyer
 */

import { Types, type ClientSession } from 'mongoose';
import { toDecimalString, toMinorUnits } from '@domain-primitives/money';
import { withTransaction } from '@infrastructure/runtime/database';
import { enqueueOutboxEvent, nudgeOutbox } from '@kernel/outbox';
import { orderService } from '@modules/orders';
import { applyLineCategoryFix, type LineCategoryFix } from '@modules/orders/friends/invoicing';
import { shopTimezone } from '@modules/shop';
import { invoicingRepository } from '../repository';
import { encryptInvoiceParty } from '../pii';
import { INVOICING_INVOICE_REISSUED_ADJUSTED } from '../events';
import {
    allocateCreditSideNumber,
    allocateInvoiceNumber,
    allocateSaleRecordNumber,
    readWinner
} from './numbering';
import { buyerOf, findInvoiceForOrder, frozenSeller } from './issue-invoice';
import { creditHeader, buyerOfInvoice } from './credit-header';
import {
    announceNearPause,
    announceStampOutsideSdi,
    creditTerms,
    digitalSaleOf,
    frozenStamp,
    initialTransmission
} from './document-terms';
import { currentSetting } from './settings';
import { figuresOfParts, frozenLinesOf, remainderOf, type DocumentFigures } from './figures';
import {
    blockingOnRow,
    isReversibleNote,
    type Adjustment,
    type FrozenLine,
    type LineCategoryBlock
} from '../domain';
import type { CreditNoteDocument, InvoiceDocument, InvoiceParty } from '../model';

/** The line a category fix retags, and what it becomes. */
export interface LineFix {
    productId: string;
    fix: LineCategoryFix;
}

/** A line-category fix found money with no product on the line's VAT row, which it would leave behind at the old VAT. */
export class LineCategoryBlockedError extends Error {
    /** @param block - what stands in the way, for the refusal's message and the to-do */
    constructor(readonly block: LineCategoryBlock) {
        super("Money with no product sits on the fixed line's VAT row");
    }
}

/** Everything one correction needs, decided before its transaction opens so a driver retry reuses it. */
interface Correction {
    /** The live invoice being replaced. */
    invoice: InvoiceDocument;
    /** The buyer the new invoice carries; `undefined` when the order carries none. */
    buyer: InvoiceParty | undefined;
    /** The outbox event's id. */
    correctionKey: string;
    /** One instant for both numbers' year and both dates. */
    issuedAt: Date;
    noteId: Types.ObjectId;
    invoiceId: Types.ObjectId;
    /** Set when staff fixed a line's category: the replacement carries that line under it. */
    lineFix?: LineFix;
}

/**
 * The lines of the replacement with the fixed line retagged: 0 %, the new category and reason; the
 * gross kept, so net and VAT re-split on their own.
 *
 * @param lines - the lines still invoiced
 * @param lineFix - the line and what it becomes
 */
const retagged = (lines: readonly FrozenLine[], { productId, fix }: LineFix): FrozenLine[] =>
    lines.map((line) =>
        line.productId === productId
            ? {
                  ...line,
                  // The old reason goes; a fix to `E` brings its own.
                  vatExemptionReason: undefined,
                  vatexCode: undefined,
                  exemptionText: undefined,
                  naturaCode: undefined,
                  legalReference: undefined,
                  ...fix
              }
            : line
    );

/**
 * Tell staff the reissue carries adjustment lines: what each nets per VAT row.
 *
 * @param correction - the correction being written
 * @param replacement - the new invoice
 * @param adjustments - what the adjustment lines net
 * @param session - the correction's transaction
 */
const announceAdjusted = (
    correction: Correction,
    replacement: InvoiceDocument,
    adjustments: readonly Adjustment[],
    session: ClientSession
): Promise<void> =>
    adjustments.length === 0
        ? Promise.resolve()
        : enqueueOutboxEvent(
              INVOICING_INVOICE_REISSUED_ADJUSTED,
              {
                  orderId: String(correction.invoice.orderId),
                  replacedInvoiceId: String(correction.invoice._id),
                  invoiceId: String(replacement._id),
                  number: replacement.number,
                  adjustments: adjustments.map((adjustment) => ({
                      category: adjustment.category,
                      rate: adjustment.rate,
                      amount: toDecimalString(adjustment.amount, correction.invoice.currency)
                  })),
                  currency: correction.invoice.currency
              },
              String(correction.invoice.orderId),
              session
          ).then(() => undefined);

/**
 * The replacement invoice's own fields: the same figures, issued now, to the buyer.
 *
 * @param correction - the correction being written
 * @param figures - what the replacement carries
 * @param number - its number
 */
const replacementFields = (
    correction: Correction,
    figures: DocumentFigures,
    number: string,
    setting: { pdfTitle?: string; pdfNotice?: string } | undefined
) => {
    const { invoice, buyer, issuedAt } = correction;
    const digitalSale = digitalSaleOf({ ...figures, currency: invoice.currency }, buyer);
    return frozenStamp(figures.lines, issuedAt, invoice.currency).then((stampDuty) => ({
        _id: correction.invoiceId,
        kind: invoice.kind,
        replacesInvoiceId: invoice._id,
        number,
        issuedAt,
        orderId: invoice.orderId,
        timezone: shopTimezone(),
        currency: invoice.currency,
        locale: invoice.locale,
        orderNumber: invoice.orderNumber,
        ...(buyer
            ? { billingAddress: encryptInvoiceParty(buyer, 'invoice', correction.invoiceId) }
            : {}),
        // Issued now, so the seller is read now, as at any other issue.
        seller: frozenSeller(),
        ...(setting?.pdfTitle === undefined ? {} : { pdfTitle: setting.pdfTitle }),
        ...(setting?.pdfNotice === undefined ? {} : { pdfNotice: setting.pdfNotice }),
        ...figures,
        // A sale record is no fiscal document: no stamp, never sent.
        ...(invoice.kind === 'invoice' && stampDuty ? { stampDuty } : {}),
        ...(digitalSale ? { digitalSale } : {}),
        ...(invoice.kind === 'invoice' ? { transmission: initialTransmission() } : {})
    }));
};

/**
 * The unit of work: work out what is still invoiced, allocate both numbers, write both documents,
 * retire the old invoice and leave the timeline row.
 *
 * What is still invoiced is read HERE, in the transaction, not before it. A refund settling at the
 * same moment writes the same credit-note counter, so the two transactions conflict, and the loser
 * runs again from the top: a correction then sees the refund's credit note, and a refund then sees
 * the invoice already cancelled (`issue-credit-note.ts`). Reading outside would let both credit
 * the same money.
 *
 * Throws when the invoice stopped being the live one since it was read: the event is then retried
 * against the newer invoice.
 *
 * @param correction - what to write
 * @param session - the correction's transaction
 * @returns the cancelling credit note and the new invoice, or `undefined` when nothing was left to cancel
 * @throws {Error} when another correction already cancelled the invoice
 */
const correctWithin = async (
    correction: Correction,
    session: ClientSession
): Promise<{ note: CreditNoteDocument; issued: InvoiceDocument } | undefined> => {
    const { invoice, issuedAt, lineFix } = correction;

    // First of all: is this still the live invoice? A winning correction may have cancelled it and
    // credited it in full, which would read below as "nothing left" and drop this correction silently.
    const live = await invoicingRepository.findInvoiceByOrderId(String(invoice.orderId), session);
    if (!live?._id.equals(invoice._id))
        throw new Error(`Invoice ${invoice.number} is no longer the live invoice of its order`);

    const notes = await invoicingRepository.findCreditNotesByInvoiceId(invoice._id, session);
    const remainder = remainderOf(invoice, notes);
    // Everything was credited already: nothing to cancel, nothing to reissue.
    if (!remainder) return undefined;
    // A product credited in full has no line left to retag: reissuing would change nothing.
    if (lineFix && remainder.parts.lines.every((line) => line.productId !== lineFix.productId))
        return undefined;
    // An amount with no product on the row would stay at the old VAT: staff reverse it first.
    const blocked =
        lineFix &&
        blockingOnRow(
            { currency: invoice.currency, lines: frozenLinesOf(invoice) },
            notes.map((note) => {
                const lines = frozenLinesOf(note);
                return {
                    id: String(note._id),
                    number: note.number,
                    total: toMinorUnits(note.grandTotal, invoice.currency),
                    reversible: isReversibleNote({
                        reason: note.reason,
                        refundId: note.refundId,
                        lines
                    }),
                    lines
                };
            }),
            lineFix.productId
        );
    if (blocked) throw new LineCategoryBlockedError(blocked);
    const cancelled = remainder.figures;
    const replacement = lineFix
        ? figuresOfParts(
              { ...remainder.parts, lines: retagged(remainder.parts.lines, lineFix) },
              invoice.currency
          )
        : cancelled;

    const numbered = await allocateCreditSideNumber(invoice, issuedAt, session);
    const terms = await creditTerms(invoice, cancelled, numbered.kind, issuedAt);
    const note = await invoicingRepository.insertCreditNote(
        {
            _id: correction.noteId,
            issuedAt,
            ...creditHeader(invoice, correction.noteId),
            ...numbered,
            reason: 'correction',
            correctionKey: correction.correctionKey,
            ...cancelled,
            ...terms
        },
        session
    );

    if (!(await invoicingRepository.markInvoiceCorrected(invoice._id, session)))
        throw new Error(`Invoice ${invoice.number} is no longer the live invoice of its order`);

    // The order follows the invoice in the same transaction, so the two never disagree on VAT.
    if (
        lineFix &&
        !(await applyLineCategoryFix(
            String(invoice.orderId),
            lineFix.productId,
            lineFix.fix,
            session
        ))
    )
        throw new Error(`Order ${String(invoice.orderId)} has no line for that product`);

    const number =
        invoice.kind === 'invoice'
            ? await allocateInvoiceNumber(issuedAt, session)
            : await allocateSaleRecordNumber(issuedAt, session);
    const setting = await currentSetting();
    const issued = await invoicingRepository.insertInvoice(
        await replacementFields(correction, replacement, number, setting),
        session
    );

    await orderService.appendTimeline(
        String(invoice.orderId),
        {
            type: 'invoice_corrected',
            data: {
                invoiceId: String(issued._id),
                number: issued.number,
                creditNoteId: String(note._id),
                creditNoteNumber: note.number
            }
        },
        session
    );

    const orderId = String(invoice.orderId);
    const buyerCountry = buyerOfInvoice(invoice)?.country;
    await announceAdjusted(correction, issued, remainder.adjustments, session);
    if (invoice.kind === 'invoice') {
        await announceStampOutsideSdi(
            {
                orderId,
                id: String(note._id),
                number: note.number,
                kind: 'credit_note',
                stampDuty: note.stampDuty
            },
            buyerCountry,
            session
        );
        await announceStampOutsideSdi(
            {
                orderId,
                id: String(issued._id),
                number: issued.number,
                kind: 'invoice',
                stampDuty: issued.stampDuty
            },
            correction.buyer?.country,
            session
        );
        await announceNearPause(orderId, issuedAt, issued.digitalSale, setting?.stopMark, session);
    }
    return { note, issued };
};

/**
 * Run one correction in its own transaction and read back what it wrote, whether this call or a
 * redelivery of the same event wrote it.
 *
 * @param correction - what to write
 */
const runCorrection = (correction: Correction): Promise<CreditNoteDocument | undefined> =>
    withTransaction((session) => correctWithin(correction, session))
        .then(() => {
            // The event goes out now, not at the next sweep.
            nudgeOutbox();
            return invoicingRepository.findCreditNoteByCorrectionKey(correction.correctionKey);
        })
        .catch(
            readWinner(() =>
                invoicingRepository.findCreditNoteByCorrectionKey(correction.correctionKey)
            )
        )
        .then((note) => note ?? undefined);

/**
 * Cancel the order's live invoice and reissue it to the buyer the order now names. A no-op when
 * the order has no invoice yet (its future invoice freezes the corrected address) or nothing is
 * left invoiced on it.
 *
 * @param orderId - the order whose billing address staff corrected
 * @param eventId - the `order.billing_corrected` outbox event's id, the key that makes a
 *   redelivery issue nothing; absent for a plain in-process emit, which has no redelivery
 * @returns the credit note this correction issued (or the one a redelivery already issued), or
 *   `undefined` when there was nothing to correct
 * @internal Freezes two numbered legal documents: only this module's `order.billing_corrected` listener may call it, so it is not on `invoicingService`.
 */
export const correctInvoice = (
    orderId: string,
    eventId: string | undefined
): Promise<CreditNoteDocument | undefined> =>
    Promise.all([findInvoiceForOrder(orderId), orderService.getById(orderId)]).then(
        ([invoice, order]) => {
            if (!invoice || !order) return undefined;

            const billing = orderService.billingAddressOf(order);
            return runCorrection({
                invoice,
                buyer: billing ? buyerOf(billing) : undefined,
                correctionKey: eventId ?? String(new Types.ObjectId()),
                issuedAt: new Date(),
                noteId: new Types.ObjectId(),
                invoiceId: new Types.ObjectId()
            });
        }
    );

/**
 * Cancel the live invoice and reissue it with one line under the category staff picked.
 *
 * @param invoice - the live invoice
 * @param lineFix - the line, by product, and what it becomes
 * @returns the new invoice, or `undefined` when nothing was left invoiced to reissue
 * @internal Freezes two numbered legal documents on staff's decision: only the staff route calls it, behind `create:CreditNote`.
 */
export const reissueWithLineFix = (
    invoice: InvoiceDocument,
    lineFix: LineFix
): Promise<InvoiceDocument | undefined> => {
    const correctionKey = String(new Types.ObjectId());
    return runCorrection({
        invoice,
        buyer: buyerOfInvoice(invoice),
        correctionKey,
        issuedAt: new Date(),
        noteId: new Types.ObjectId(),
        invoiceId: new Types.ObjectId(),
        lineFix
    }).then((note) =>
        note
            ? invoicingRepository
                  .findInvoiceByOrderId(String(invoice.orderId))
                  .then((issued) => issued ?? undefined)
            : undefined
    );
};
