/**
 * @module
 * Staff's fix for a line the tax point could not categorise (`order.line_category_unresolved`): the
 * line becomes `Z` or `E` at 0 %, its gross kept, and its reason (for `E`) worded as the country
 * words it on the invoice's own day. The order's VAT summary derives from its lines, so changing the
 * line is what makes the order and the reissued invoice agree on VAT.
 *
 * @see docs/modules/orders.md#the-tax-point
 */

import type { ClientSession } from 'mongoose';
import { taxRulesService } from '@modules/tax-rules';
import type { FrozenOrderLineProduct } from '../model';
import { orderRepository } from '../repository';
import { frozenReason } from './snapshot';

/** What a line becomes: a category at 0 %, and for `E` the reason as it was worded then. */
export type LineCategoryFix = Pick<
    FrozenOrderLineProduct,
    | 'taxRate'
    | 'vatCategory'
    | 'vatExemptionReason'
    | 'vatexCode'
    | 'exemptionText'
    | 'naturaCode'
    | 'legalReference'
>;

/**
 * The frozen fields of a line fixed to `category`, read from the rules in force on `at`.
 *
 * @param category - `Z`, or `E` with a reason key
 * @param reasonKey - the reason's key; required with `E`, ignored with `Z`
 * @param at - the invoice's own day: the reason must be worded then
 * @returns the fix, or `undefined` for an `E` whose key has no entry in force on that day
 */
export const lineCategoryFix = (
    category: 'Z' | 'E',
    reasonKey: string | undefined,
    at: Date
): Promise<LineCategoryFix | undefined> =>
    taxRulesService.countryRulesAt(at).then((rules) => {
        if (category === 'Z') return { taxRate: 0, vatCategory: 'Z' };
        const reason = reasonKey === undefined ? {} : frozenReason(reasonKey, rules);
        return reason.vatExemptionReason === undefined
            ? undefined
            : { taxRate: 0, vatCategory: 'E', ...reason };
    });

/**
 * Write the fix onto the order's line, in the caller's transaction.
 *
 * @param orderId - the order whose line is retagged
 * @param productId - the line, named by its product
 * @param fix - what {@link lineCategoryFix} returned
 * @param session - the reissue's transaction
 * @returns whether a line of that product was found
 * @internal The write beneath invoicing's guarded reissue: only `invoicing` calls it, through `src/modules/orders/friends/invoicing.ts`.
 */
export const applyLineCategoryFix = (
    orderId: string,
    productId: string,
    fix: LineCategoryFix,
    session: ClientSession
): Promise<boolean> => orderRepository.fixLineCategory(orderId, productId, fix, session);
