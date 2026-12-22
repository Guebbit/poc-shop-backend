/**
 * @module
 * Controllers of the two staff writes that reissue a legal document: the credit note by hand and
 * the line-category fix. Both sit behind `create:CreditNote` and a recent re-authentication.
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
