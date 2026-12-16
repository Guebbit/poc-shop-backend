/**
 * @module
 * In any module: a create controller validates the body against the generated schema, calls the
 * service, and answers 201 with a Location.
 * Here: POST /tax-rules/rates, add one VAT rate entry.
 *
 * @see docs/understand/request-flow.md#what-each-layer-does
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import type { Request, Response } from 'express';
import { CreateTaxRateBody } from '@api/schemas.zod';
import { createdResponse } from '@infrastructure/http/response';
import { callerContextOf } from '@infrastructure/http/request';
import { catchAs, parseBody, refused } from '@infrastructure/http/controller';
import type { TaxRate } from '@types';
import { taxRulesService } from '../services';

/**
 * POST /tax-rules/rates (admin)
 * Validates the body against the generated schema, then adds the entry.
 */
export const postTaxRate = (request: Request, response: Response) => {
    const body = parseBody(CreateTaxRateBody, request.body, response);
    if (!body) return Promise.resolve();

    return taxRulesService
        .addTaxRate(body, callerContextOf(request))
        .then((result) => {
            if (refused(response, result)) return;
            createdResponse<TaxRate>(response, result.data, '/tax-rules/rates');
        })
        .catch(catchAs(response, 'postTaxRate'));
};
