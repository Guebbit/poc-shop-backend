/**
 * @module
 * POST /payments/:id/reconcile
 * Staff marking a payment refunded past what was paid as understood. Answers the payment. The
 * route carries `updateAll:Payment`; the service refuses a payment that is not over-refunded or is
 * already reconciled at its current excess.
 */

import type { Request, Response } from 'express';
import { successResponse } from '@infrastructure/http/response';
import { catchAs, parseBody, refused } from '@infrastructure/http/controller';
import { callerContextOf } from '@infrastructure/http/request';
import { requireId } from '@infrastructure/http/ids';
import { ReconcilePaymentBody } from '@api/schemas.zod';
import { markReconciled } from '../services/reconcile';
import { presentWithActions } from '../services/view';

/** Handles `POST /payments/:id/reconcile`. */
export const postPaymentReconcile = (request: Request<{ id?: string }>, response: Response) => {
    const paymentId = requireId(request, response, { notFound: 'payments.not-found' });
    if (!paymentId) return;
    const body = parseBody(ReconcilePaymentBody, request.body, response);
    if (!body) return;

    // `getAuth, isAuth` run on the whole router, so a caller reaching this route has an auth context.
    const authContext = request.authContext!;
    return markReconciled(paymentId, body.reason, authContext, callerContextOf(request))
        .then((result) => {
            if (refused(response, result)) return;
            return presentWithActions(result.data, authContext).then((payment) => {
                successResponse(response, payment, 200);
            });
        })
        .catch(catchAs(response, 'postPaymentReconcile'));
};
