/**
 * @module
 * In any module: a controller is thin wiring - decode the request, call the service, shape the
 * answer.
 * Here: GET /tax-rules/exemption-reasons, one page of exemption reason entries, newest first.
 *
 * @see docs/understand/request-flow.md#what-each-layer-does
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import { ListExemptionReasonsQueryParams } from '@api/schemas.zod';
import { pageSchema, pageSizeSchema } from '@infrastructure/http/schemas';
import { callerContextOf } from '@infrastructure/http/request';
import { createListController } from '@infrastructure/surfaces/create-list-controller';
import { taxRulesService } from '../services';

/** GET /tax-rules/exemption-reasons (admin). */
export const getExemptionReasons = createListController({
    entity: 'exemptionReasons',
    schema: ListExemptionReasonsQueryParams.extend({
        page: pageSchema,
        pageSize: pageSizeSchema
    }).partial(),
    runList: (parsed, request) =>
        taxRulesService.listExemptionReasons(parsed, callerContextOf(request))
});
