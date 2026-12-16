/**
 * @module
 * In any module: a controller is thin wiring - decode the request, call the service, shape the
 * answer.
 * Here: GET /tax-rules/rates, one page of VAT rate entries, newest first.
 *
 * @see docs/understand/request-flow.md#what-each-layer-does
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import { ListTaxRatesQueryParams } from '@api/schemas.zod';
import { pageSchema, pageSizeSchema } from '@infrastructure/http/schemas';
import { callerContextOf } from '@infrastructure/http/request';
import { createListController } from '@infrastructure/surfaces/create-list-controller';
import { taxRulesService } from '../services';

/** GET /tax-rules/rates (admin). */
export const getTaxRates = createListController({
    entity: 'taxRates',
    schema: ListTaxRatesQueryParams.extend({
        page: pageSchema,
        pageSize: pageSizeSchema
    }).partial(),
    runList: (parsed, request) => taxRulesService.listTaxRates(parsed, callerContextOf(request))
});
