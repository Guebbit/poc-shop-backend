/**
 * @module
 * Controllers of the three staff writes that issue or reissue a legal document: the credit note by
 * hand, its reversal and the line-category fix. All sit behind `create:CreditNote` and a recent re-authentication.
 */

import type { Request, Response } from 'express';
import { CreateOrderCreditNoteBody, FixOrderLineCategoryBody } from '@api/schemas.zod';
import type { CreditNoteSummary, OrderDocument } from '@types';
import { createdResponse, successResponse } from '@infrastructure/http/response';
import { requireId } from '@infrastructure/http/ids';
import { callerContextOf } from '@infrastructure/http/request';
import { catchAs, parseBody, refused } from '@infrastructure/http/controller';
import { issueCreditByHand } from '../services/credit-by-hand';
import { fixLineCategory } from '../services/fix-line-category';
import { reverseCreditNote } from '../services/reverse-credit-note';
import { presentCreditNoteSummary, presentInvoiceRow } from '../presenter';

/** POST /orders/:id/credit-notes (staff). */
export const postOrderCreditNote = (request: Request<{ id?: string }>, response: Response) => {
    const id = requireId(request, response, { notFound: 'orders.not-found' });
    if (!id) return;
    const body = parseBody(CreateOrderCreditNoteBody, request.body, response);
    if (!body) return;

    return issueCreditByHand(id, body, callerContextOf(request))
        .then((result) => {
            if (refused(response, result)) return;
            createdResponse<CreditNoteSummary>(
                response,
                presentCreditNoteSummary(result.data),
                `/orders/${id}/credit-notes`
            );
        })
        .catch(catchAs(response, 'postOrderCreditNote'));
};

/** POST /orders/:id/credit-notes/:creditNoteId/reverse (staff). */
export const postOrderCreditNoteReversal = (
    request: Request<{ id?: string; creditNoteId?: string }>,
    response: Response
) => {
    const id = requireId(request, response, { notFound: 'orders.not-found' });
    if (!id) return;

    return reverseCreditNote(id, request.params.creditNoteId ?? '', callerContextOf(request))
        .then((result) => {
            if (refused(response, result)) return;
            createdResponse<OrderDocument>(
                response,
                result.data,
                `/orders/${id}/documents/${result.data.id}`
            );
        })
        .catch(catchAs(response, 'postOrderCreditNoteReversal'));
};

/** POST /orders/:id/invoice/line-category (staff). */
export const postOrderLineCategory = (request: Request<{ id?: string }>, response: Response) => {
    const id = requireId(request, response, { notFound: 'orders.not-found' });
    if (!id) return;
    const body = parseBody(FixOrderLineCategoryBody, request.body, response);
    if (!body) return;

    return fixLineCategory(id, body, request.authContext, callerContextOf(request))
        .then((result) => {
            if (refused(response, result)) return;
            successResponse<OrderDocument>(response, presentInvoiceRow(result.data));
        })
        .catch(catchAs(response, 'postOrderLineCategory'));
};
