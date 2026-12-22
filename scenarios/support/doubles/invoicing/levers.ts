/**
 * @module
 * The demo profile's invoicing lever: `POST /__test/invoicing/einvoice-outcome`, which tells the
 * fake e-invoice network what to answer for an order's invoice the next time it is sent (accepted,
 * pending or rejected with a kind). The sweep (`POST /__test/jobs/sweep:einvoices`) then sends it.
 *
 * Its own file, beside `./fake`, because `invoicing` is a `tier:shop` module and the core tiers
 * carry no such folder. `../levers.generated.ts` is rebuilt from the folders that remain.
 */

import type { Express, Request, Response } from 'express';
import { z } from 'zod';
import { ObjectId } from 'mongodb';
import { rejectResponse } from '@infrastructure/http/response';
import { isObjectIdString } from '@infrastructure/persistence/create-repository';
import { connection } from '@infrastructure/runtime/database';
import { setFakeEInvoiceOutcome } from './fake';

/**
 * The body: the order, and what the network answers for its invoice. A `rejected` answer names its
 * kind (`never_issued` is the one staff can send again) and, optionally, the network's words.
 */
const OUTCOME_BODY = z.object({
    orderId: z.string().refine((value) => isObjectIdString(value), 'not an order id'),
    status: z.enum(['accepted', 'pending', 'rejected']),
    rejectionKind: z.enum(['never_issued', 'refused_by_buyer']).default('never_issued'),
    rejectionReason: z.string().min(1).max(500).optional()
});

/**
 * Mount the lever.
 * @param app - the application being assembled
 */
export const installLever = (app: Express): void => {
    app.post('/__test/invoicing/einvoice-outcome', (request: Request, response: Response) => {
        const body = OUTCOME_BODY.safeParse(request.body ?? {});
        if (!body.success) {
            rejectResponse(response, 400, [z.prettifyError(body.error)]);
            return;
        }
        const wanted = body.data;

        connection
            .collection('invoices')
            .findOne({ orderId: new ObjectId(wanted.orderId), kind: 'invoice' })
            .then((invoice) => {
                if (!invoice) {
                    rejectResponse(response, 404, ['no invoice for this order']);
                    return;
                }
                setFakeEInvoiceOutcome(String(invoice._id), {
                    status: wanted.status,
                    ...(wanted.status === 'rejected'
                        ? {
                              rejectionKind: wanted.rejectionKind,
                              ...(wanted.rejectionReason === undefined
                                  ? {}
                                  : { rejectionReason: wanted.rejectionReason })
                          }
                        : {})
                });
                response.status(204).end();
            })
            .catch((error: unknown) => {
                rejectResponse(response, 500, [
                    error instanceof Error ? error.message : 'lookup failed'
                ]);
            });
    });
};
