/**
 * @module
 * `POST /orders/{id}/credit-notes/{creditNoteId}/reverse`: staff cancel a credit note with a debit
 * note (a TD05). The debit note mirrors the credit note's figures, all positive, so the VAT of the
 * two cancels to the cent and the invoice has again what the note took off it. It is the first of
 * the three steps that repair a line's VAT category once money with no product sits on its row:
 * reverse the note, fix the category, issue the note again.
 *
 * @see docs/modules/invoicing.md#reversing-a-credit-note
 */

import { Types, type ClientSession } from 'mongoose';
import type { CallerContext, OrderDocument as OrderDocumentRow } from '@types';
import { ERROR_CODES } from '@api/error-codes';
import {
    generateReject,
    generateSuccess,
    type ResponseReject,
    type ResponseSuccess
} from '@infrastructure/http/response';
import { t } from '@infrastructure/i18n';
import { recordAudit } from '@infrastructure/observability/audit';
import { isObjectIdString } from '@infrastructure/persistence/create-repository';
import { withTransaction } from '@infrastructure/runtime/database';
import { nudgeOutbox } from '@kernel/outbox';
import { orderService } from '@modules/orders';
import { invoicingAuditActions } from '../audit';
import { isReversibleNote } from '../domain';
import type { CreditNoteDocument, DebitNoteDocument, InvoiceDocument } from '../model';
import { invoicingRepository } from '../repository';
import { buyerOfInvoice, creditHeader } from './credit-header';
import { rowOf } from './documents';
import { announceStampOutsideSdi, debitTerms } from './document-terms';
import { frozenLinesOf, mirrorOf } from './figures';
import { findInvoiceForOrder } from './issue-invoice';
import { creditNoteNotIssued, missingInvoice } from './missing';
import { allocateDebitSideNumber, readWinner } from './numbering';

/** Why a note was not reversed: staff cannot reverse it at all, or somebody already did. */
type Refusal = 'not-reversible' | 'already-reversed';

/**
 * The 409 for a note that cannot be reversed, or already was.
 * @param refusal - which of the two
 */
const refused = (refusal: Refusal): ResponseReject =>
    refusal === 'already-reversed'
        ? generateReject(409, [
              {
                  code: ERROR_CODES.ORDER_CREDIT_NOTE_ALREADY_REVERSED,
                  message: t('invoicing.credit-note-already-reversed')
              }
          ])
        : generateReject(409, [
              {
                  code: ERROR_CODES.ORDER_CREDIT_NOTE_NOT_REVERSIBLE,
                  message: t('invoicing.credit-note-not-reversible')
              }
          ]);

/**
 * The unit of work: confirm the note is on the order's LIVE invoice, may be reversed and is not
 * yet, then number, insert and leave the timeline row.
 *
 * Read in the transaction, with its session. The number comes from the invoice counter (a sale
 * record's debit record writes the sale record), the one a correction of the invoice writes too, so
 * a reversal racing a category fix conflicts and the loser runs again: it then finds the invoice
 * gone and answers "not reversible".
 *
 * @param invoice - the live invoice read before the transaction
 * @param note - the credit note to cancel
 * @param ids - the debit document's pre-allocated `_id` and issue instant
 * @param session - the reversal's transaction
 */
const reverseWithin = async (
    invoice: InvoiceDocument,
    note: CreditNoteDocument,
    ids: { _id: Types.ObjectId; issuedAt: Date },
    session: ClientSession
): Promise<DebitNoteDocument | Refusal> => {
    const live = await invoicingRepository.findInvoiceByOrderId(String(invoice.orderId), session);
    if (
        !live?._id.equals(note.invoiceId) ||
        !isReversibleNote({
            reason: note.reason,
            refundId: note.refundId,
            lines: frozenLinesOf(note)
        })
    )
        return 'not-reversible';
    if (await invoicingRepository.findDebitNoteByCreditNoteId(note._id, session))
        return 'already-reversed';

    const numbered = await allocateDebitSideNumber(live, ids.issuedAt, session);
    const terms = await debitTerms(note, numbered.kind, ids.issuedAt);
    const debit = await invoicingRepository.insertDebitNote(
        {
            ...ids,
            ...creditHeader(live, ids._id, 'debit-note'),
            ...numbered,
            reason: 'credit_note_reversed',
            reversesCreditNoteId: note._id,
            reversesCreditNoteNumber: note.number,
            ...mirrorOf(note),
            ...terms
        },
        session
    );
    await announceStampOutsideSdi(
        {
            orderId: String(live.orderId),
            id: String(debit._id),
            number: debit.number,
            kind: 'debit_note',
            stampDuty: debit.stampDuty
        },
        buyerOfInvoice(live)?.country,
        session
    );
    await orderService.appendTimeline(
        String(live.orderId),
        {
            type: debit.kind === 'debit_note' ? 'debit_note_issued' : 'debit_record_issued',
            data: {
                debitNoteId: String(debit._id),
                number: debit.number,
                creditNoteId: String(note._id),
                creditNoteNumber: note.number
            }
        },
        session
    );
    return debit;
};

/**
 * Cancel one credit note of an order with a debit note.
 *
 * @param orderId - the order the credit note must belong to
 * @param creditNoteId - the note to reverse; unchecked, since a malformed id answers 404 like an unknown one
 * @param context - who acted, for the audit row
 * @returns the debit document as a staff row, a 404, or a 409 when the note cannot be reversed or already was
 * @internal Freezes a numbered legal document on staff's decision: only the staff route calls it, behind `create:CreditNote`.
 */
export const reverseCreditNote = (
    orderId: string,
    creditNoteId: string,
    context: CallerContext
): Promise<ResponseSuccess<OrderDocumentRow> | ResponseReject> =>
    isObjectIdString(creditNoteId)
        ? Promise.all([
              findInvoiceForOrder(orderId),
              invoicingRepository.findCreditNoteById(orderId, creditNoteId)
          ]).then(([invoice, note]) => {
              if (!invoice) return missingInvoice(orderId);
              if (!note) return creditNoteNotIssued();
              // The document's _id is minted before the transaction: the driver may re-run it.
              const ids = { _id: new Types.ObjectId(), issuedAt: new Date() };
              return withTransaction((session) => reverseWithin(invoice, note, ids, session))
                  .catch(
                      readWinner(() => invoicingRepository.findDebitNoteByCreditNoteId(note._id))
                  )
                  .then((result) => {
                      if (typeof result === 'string') return refused(result);
                      // A lost race reads back the winner's document, which is not this call's own.
                      if (!result._id.equals(ids._id)) return refused('already-reversed');
                      // A stamp event, when one was written, goes out now, not at the next sweep.
                      nudgeOutbox();
                      recordAudit(context, {
                          action: invoicingAuditActions.ADMIN_CREDIT_NOTE_REVERSED,
                          outcome: 'success',
                          targetType: 'credit_note',
                          targetId: creditNoteId,
                          metadata: { orderId, debitNoteId: String(result._id) }
                      });
                      return generateSuccess(rowOf(result, { reversible: false }));
                  });
          })
        : orderService
              .getById(orderId)
              .then((order) =>
                  order ? creditNoteNotIssued() : generateReject(404, [t('orders.not-found')])
              );
