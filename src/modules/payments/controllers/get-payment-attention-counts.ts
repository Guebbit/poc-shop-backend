/**
 * @module
 * GET /payments/attention/counts — how many rows each kind of `GET /payments/attention` lists.
 */

import type { Request, Response } from 'express';
import { successResponse } from '@infrastructure/http/response';
import { catchAs } from '@infrastructure/http/controller';
import { paymentService } from '../services';

/** Handles `GET /payments/attention/counts`. */
export const getPaymentAttentionCounts = (_request: Request, response: Response) =>
    paymentService
        .attentionCounts()
        .then((result) => {
            successResponse(response, result);
        })
        .catch(catchAs(response, 'getPaymentAttentionCounts'));
