/**
 * @module
 * Staff controller for the VAT choices a product form offers — a thin adapter from the service's
 * `taxOptions()` onto the standard success response.
 */

import type { Request, Response } from 'express';
import { successResponse } from '@infrastructure/http/response';
import { catchAs } from '@infrastructure/http/controller';
import type { ProductTaxOptions } from '@types';
import { productService } from '../services';

/**
 * GET /products/tax-options
 * Today's tax classes with their rates, the categories the country allows and the exemption
 * reasons in force. Needs `update:Product`, which every holder of `create:Product` also holds.
 */
export const getProductTaxOptions = (_request: Request, response: Response) =>
    productService
        .taxOptions()
        .then((options) => {
            successResponse<ProductTaxOptions>(response, options);
        })
        .catch(catchAs(response, 'getProductTaxOptions'));
