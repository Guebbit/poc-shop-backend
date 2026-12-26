/**
 * @module
 * PDF debit-note controller — {@link import('./get-order-credit-note').getOrderCreditNote}'s twin:
 * `200` for a debit note of the order, `404` for one it does not have — never issued, or another
 * order's — or an order that does not exist, `500` on a render failure.
 */

import type { Request, Response } from 'express';
import { buyerIdOf } from '@modules/orders';
import { invoicingService } from '../services';
import { requireId } from '@infrastructure/http/ids';
import { catchAs, refused } from '@infrastructure/http/controller';
import { callerContextOf } from '@infrastructure/http/request';
import { recordStaffRead } from '@kernel/staff-read';
import { invoicingAuditActions } from '../audit';
import { sendPdf } from './send-pdf';

/** GET /orders/:id/debit-notes/:debitNoteId — the debit-note PDF; non-admin callers see only their own order's, and staff need the payments staff read. */
export const getOrderDebitNote = (
    request: Request<{ id?: string; debitNoteId?: string }>,
    response: Response
) => {
    const id = requireId(request, response, { notFound: 'orders.not-found' });
    if (!id) return;

    return invoicingService
        .debitNoteForCaller(
            id,
            request.params.debitNoteId,
            request.authContext,
            callerContextOf(request)
        )
        .then((result) => {
            if (refused(response, result)) return undefined;
            const { document: debitNote, order } = result.data;

            recordStaffRead(request, {
                key: 'readAll:Order',
                action: invoicingAuditActions.ADMIN_DEBIT_NOTE_VIEWED,
                targetType: 'debit_note',
                // The row id, not the number: it repeats across the invoice series.
                targetId: String(debitNote._id),
                subjectId: buyerIdOf(order)
            });

            return invoicingService
                .renderDebitNotePdf(debitNote)
                .then((pdf) => sendPdf(response, `debit-note-${debitNote.number}.pdf`, pdf));
        })
        .catch(catchAs(response, 'Debit note generation failed'));
};
