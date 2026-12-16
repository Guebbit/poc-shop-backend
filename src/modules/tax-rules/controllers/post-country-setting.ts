/**
 * @module
 * In any module: a create controller validates the body against the generated schema, calls the
 * service, and answers 201 with a Location.
 * Here: POST /tax-rules/country-settings, add one country setting entry.
 *
 * @see docs/understand/request-flow.md#what-each-layer-does
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import type { Request, Response } from 'express';
import { CreateCountrySettingBody } from '@api/schemas.zod';
import { createdResponse } from '@infrastructure/http/response';
import { callerContextOf } from '@infrastructure/http/request';
import { catchAs, parseBody, refused } from '@infrastructure/http/controller';
import type { CountrySetting } from '@types';
import { taxRulesService } from '../services';

/**
 * POST /tax-rules/country-settings (admin)
 * Validates the body against the generated schema, then adds the entry.
 */
export const postCountrySetting = (request: Request, response: Response) => {
    const body = parseBody(CreateCountrySettingBody, request.body, response);
    if (!body) return Promise.resolve();

    return taxRulesService
        .addCountrySetting(body, callerContextOf(request))
        .then((result) => {
            if (refused(response, result)) return;
            createdResponse<CountrySetting>(response, result.data, '/tax-rules/country-settings');
        })
        .catch(catchAs(response, 'postCountrySetting'));
};
