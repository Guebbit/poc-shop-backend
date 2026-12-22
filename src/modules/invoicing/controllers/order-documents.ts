/**
 * @module
 * Controllers of the staff documents routes: the list, one row and the send-again.
 */

import type { Request, Response } from 'express';
import type { OrderDocument, OrderDocumentsResponse } from '@types';
import { successResponse } from '@infrastructure/http/response';
import { requireId } from '@infrastructure/http/ids';
import { callerContextOf } from '@infrastructure/http/request';
import { catchAs, refused } from '@infrastructure/http/controller';
import { getOrderDocument, listOrderDocuments, sendOrderDocument } from '../services/documents';

/** GET /orders/:id/documents (staff). */
export const getOrderDocuments = (request: Request<{ id?: string }>, response: Response) => {
    const id = requireId(request, response, { notFound: 'orders.not-found' });
    if (!id) return;

    return listOrderDocuments(id)
        .then((result) => {
            if (refused(response, result)) return;
            successResponse<OrderDocumentsResponse>(response, { items: result.data });
        })
        .catch(catchAs(response, 'getOrderDocuments'));
};

/** GET /orders/:id/documents/:documentId (staff). */
export const getOneOrderDocument = (
    request: Request<{ id?: string; documentId?: string }>,
    response: Response
) => {
    const id = requireId(request, response, { notFound: 'orders.not-found' });
    if (!id) return;

    return getOrderDocument(id, request.params.documentId ?? '')
        .then((result) => {
            if (refused(response, result)) return;
            successResponse<OrderDocument>(response, result.data);
        })
        .catch(catchAs(response, 'getOneOrderDocument'));
};

/** POST /orders/:id/documents/:documentId/send (staff). */
export const postOrderDocumentSend = (
    request: Request<{ id?: string; documentId?: string }>,
    response: Response
) => {
    const id = requireId(request, response, { notFound: 'orders.not-found' });
    if (!id) return;

    return sendOrderDocument(id, request.params.documentId ?? '', callerContextOf(request))
        .then((result) => {
            if (refused(response, result)) return;
            successResponse<OrderDocument>(response, result.data);
        })
        .catch(catchAs(response, 'postOrderDocumentSend'));
};
