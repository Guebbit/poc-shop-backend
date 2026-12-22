/**
 * @module
 * Controllers of `/invoicing/settings`: the staff list, the staff add (201 with the list as its
 * `Location`: there is no item route) and the storefront read of what checkout needs.
 */

import type { Request, Response } from 'express';
import { CreateInvoicingSettingBody } from '@api/schemas.zod';
import { createdResponse, successResponse } from '@infrastructure/http/response';
import { callerContextOf } from '@infrastructure/http/request';
import { catchAs, parseBody, refused } from '@infrastructure/http/controller';
import type { CurrentInvoicingSetting, InvoicingSetting, InvoicingSettingsResponse } from '@types';
import { addSetting, listSettings, readCurrent } from '../services/settings';

/** GET /invoicing/settings (staff): every entry, newest first. */
export const getInvoicingSettings = (request: Request, response: Response) =>
    listSettings(callerContextOf(request))
        .then((items) => {
            successResponse<InvoicingSettingsResponse>(response, { items });
        })
        .catch(catchAs(response, 'getInvoicingSettings'));

/** POST /invoicing/settings (staff, step-up): add one entry. */
export const postInvoicingSetting = (request: Request, response: Response) => {
    const body = parseBody(CreateInvoicingSettingBody, request.body, response);
    if (!body) return Promise.resolve();

    return addSetting(body, callerContextOf(request))
        .then((entry) => {
            createdResponse<InvoicingSetting>(response, entry, '/invoicing/settings');
        })
        .catch(catchAs(response, 'postInvoicingSetting'));
};

/** GET /invoicing/settings/current (guests too): the checkout fields of the newest entry. */
export const getCurrentInvoicingSetting = (request: Request, response: Response) =>
    readCurrent(request.authContext)
        .then((result) => {
            if (refused(response, result)) return;
            successResponse<CurrentInvoicingSetting>(response, result.data);
        })
        .catch(catchAs(response, 'getCurrentInvoicingSetting'));
