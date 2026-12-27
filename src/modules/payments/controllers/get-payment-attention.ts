/**
 * @module
 * GET /payments/attention — one page of what still needs a person, one kind at a time: stale,
 * refused, reversed and over-refunded refunds, refunds owed by hand, and open disputes.
 */

import { ListPaymentAttentionQueryParams } from '@api/schemas.zod';
import { pageSchema, pageSizeSchema } from '@infrastructure/http/schemas';
import { createSearchController } from '@infrastructure/surfaces/create-search-controller';
import { paymentService } from '../services';

/** The generated query schema with the shared `page`/`pageSize`; the search factory decodes their text. */
const listAttentionQuerySchema = ListPaymentAttentionQueryParams.extend({
    page: pageSchema,
    pageSize: pageSizeSchema
});

/** Handles `GET /payments/attention`. */
export const getPaymentAttention = createSearchController({
    entity: 'paymentAttention',
    schema: listAttentionQuerySchema,
    runSearch: ({ kind, page, pageSize }) =>
        paymentService.listAttention(kind, {
            ...(page ? { page } : {}),
            ...(pageSize ? { pageSize } : {})
        })
});
