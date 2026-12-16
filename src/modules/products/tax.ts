/**
 * @module
 * Resolving a product's tax class into the decimal VAT rate it is actually charged. Lives beside
 * the model rather than in `orders`, since the class-to-rate lookup is the catalogue's, not any one
 * order's — `orders` freezes whatever this returns, it does not decide it. A class with no rate in
 * force is refused: `resolveTaxRate` throws.
 */

import { taxRulesService } from '@modules/tax-rules';
import type { Product } from '@types';

/** Mirrors `TaxClass` on the contract — the values a product's `taxClass` may hold. */
export type TaxClass = NonNullable<Product['taxClass']>;

/**
 * Mirrors `RateType` on the contract — the values a product's `rateType` may hold. Unlike
 * `TaxClass`, this is never resolved into anything: it rides frozen onto an order line as-is, and
 * an invoice reads it straight off that freeze — see `orders/services/snapshot.ts`.
 */
export type RateType = NonNullable<Product['rateType']>;

/**
 * The decimal VAT rate a product is charged today, from its own `taxClass`: the shop's dated
 * entry for that class (`tax-rules`). Absent means the `standard` class, so a product always
 * resolves to a real number and an order line never freezes an optional one with a hole in it.
 * @param taxClass - the product's own class, or `undefined` for `standard`
 * @returns the resolved decimal rate (0.22 for 22%)
 * @throws {Error} when the class has no rate in force: the shop has not set one up
 */
export const resolveTaxRate = (taxClass: TaxClass = 'standard'): Promise<number> =>
    taxRulesService.rateFor(taxClass, new Date()).then((rate) => {
        if (rate === undefined) throw new Error(`No VAT rate is in force for "${taxClass}"`);
        return rate;
    });
