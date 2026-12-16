/**
 * @module
 * In any module: a create controller validates the body against the generated schema, calls the
 * service, and answers 201 with a Location.
 * Here: POST /tax-rules/exemption-reasons, add one exemption reason entry.
 *
 * @see docs/understand/request-flow.md#what-each-layer-does
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import type { Request, Response } from 'express';
import { CreateExemptionReasonBody } from '@api/schemas.zod';
import { createdResponse } from '@infrastructure/http/response';
import { callerContextOf } from '@infrastructure/http/request';
import { catchAs, parseBody, refused } from '@infrastructure/http/controller';
import type { ExemptionReason } from '@types';
import { taxRulesService } from '../services';

/**
 * POST /tax-rules/exemption-reasons (admin)
 * Validates the body against the generated schema, then adds the entry.
 */
export const postExemptionReason = (request: Request, response: Response) => {
    const body = parseBody(CreateExemptionReasonBody, request.body, response);
    if (!body) return Promise.resolve();

    return taxRulesService
        .addExemptionReason(body, callerContextOf(request))
        .then((result) => {
            if (refused(response, result)) return;
            createdResponse<ExemptionReason>(response, result.data, '/tax-rules/exemption-reasons');
        })
        .catch(catchAs(response, 'postExemptionReason'));
};
