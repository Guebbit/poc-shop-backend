/**
 * @module
 * GET /orders/:id/debit-notes — the list a client picks a download from. One row per credit note staff
 * reversed on the order, `[]` for an order with none or one whose money the caller may not read, `404`
 * for an order the caller cannot see.
 */

import type { Request, Response } from 'express';
import { invoicingService } from '../services';
import { presentDebitNoteSummary } from '../presenter';
import { successResponse } from '@infrastructure/http/response';
import { requireId } from '@infrastructure/http/ids';
import { catchAs, refused } from '@infrastructure/http/controller';
import { callerContextOf } from '@infrastructure/http/request';
import type { DebitNoteSummary } from '@types';

/** GET /orders/:id/debit-notes — non-admin callers see only their own order's; staff need the payments staff read. */
export const getOrderDebitNotes = (request: Request<{ id?: string }>, response: Response) => {
    const id = requireId(request, response, { notFound: 'orders.not-found' });
    if (!id) return;

    return invoicingService
        .debitNotesForCaller(id, request.authContext, callerContextOf(request))
        .then((result) => {
            if (refused(response, result)) return;
            successResponse<{ items: DebitNoteSummary[] }>(
                response,
                { items: result.data.map((note) => presentDebitNoteSummary(note)) },
                200
            );
        })
        .catch(catchAs(response, 'getOrderDebitNotes'));
};
