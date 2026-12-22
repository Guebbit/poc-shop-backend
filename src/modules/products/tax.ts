/**
 * @module
 * Resolving a product's tax class into the decimal VAT rate it is actually charged. Lives beside
 * the model rather than in `orders`, since the class-to-rate lookup is the catalogue's, not any one
 * order's — `orders` freezes whatever this returns, it does not decide it. A class with no rate in
 * force is refused: `resolveTaxRate` throws.
 */

import { taxRulesService, vatRules } from '@modules/tax-rules';
import type { Product, ProductTaxOptions } from '@types';
import { fieldError, generateReject, type ResponseReject } from '@infrastructure/http/response';
import { t } from '@infrastructure/i18n';

/** Mirrors `TaxClass` on the contract — the values a product's `taxClass` may hold. */
export type TaxClass = NonNullable<Product['taxClass']>;

/**
 * Mirrors `ProductVatCategory` on the contract — the values a product's `vatCategory` may hold.
 * Unlike `TaxClass`, it is not resolved into anything: it rides frozen onto an order line with the
 * exemption reason's wording, and an invoice reads it from that freeze — see
 * `orders/services/snapshot.ts`.
 */
export type VatCategory = NonNullable<Product['vatCategory']>;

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

/** The tax terms of a product as a write leaves them: what the 0 % rules are checked against. */
export interface TaxTerms {
    taxClass?: TaxClass | null | undefined;
    vatCategory?: VatCategory | null | undefined;
    vatExemptionReason?: string | null | undefined;
}

/**
 * The refusal of tax terms a product may not carry, or nothing. A class above 0 % today takes
 * neither category nor reason; one at 0 % needs a category the country allows today, and `E`
 * needs a reason in force while `Z` takes none (EN 16931 BR-Z-10). `S` is never stored: the
 * contract does not offer it.
 *
 * @param terms - the product's class, category and reason as the write leaves them
 * @returns a 422 naming the field, or `undefined`
 */
export const taxTermsRefusal = (terms: TaxTerms): Promise<ResponseReject | undefined> => {
    const now = new Date();
    const refuse = (field: string, key: string): ResponseReject =>
        generateReject(422, [fieldError(field, t(`products.${key}`))]);
    return Promise.all([
        taxRulesService.rateFor(terms.taxClass ?? 'standard', now),
        taxRulesService.countryRulesAt(now)
    ]).then(([rate, rules]) => {
        const { vatCategory, vatExemptionReason } = terms;
        if (rate !== 0)
            return vatCategory || vatExemptionReason
                ? refuse(
                      vatCategory ? 'vatCategory' : 'vatExemptionReason',
                      'vat-category-needs-zero-rate'
                  )
                : undefined;
        if (!vatCategory) return refuse('vatCategory', 'vat-category-required');
        if (!rules.allowedCategories.includes(vatCategory))
            return refuse('vatCategory', 'vat-category-not-allowed');
        if (vatCategory === 'Z')
            return vatExemptionReason
                ? refuse('vatExemptionReason', 'vat-reason-not-allowed')
                : undefined;
        if (!vatExemptionReason) return refuse('vatExemptionReason', 'vat-reason-required');
        return rules.exemptionReasons.some((reason) => reason.key === vatExemptionReason)
            ? undefined
            : refuse('vatExemptionReason', 'vat-reason-not-in-force');
    });
};

/**
 * Today's VAT choices for a product form: every class with a rate in force, the categories a
 * class at 0 % may carry, the exemption reasons in force. No history, no future entries.
 */
export const taxOptions = (): Promise<ProductTaxOptions> => {
    const now = new Date();
    return Promise.all([
        Promise.all(
            [...vatRules.ratedClasses, vatRules.zeroClass].map((taxClass) =>
                taxRulesService.rateFor(taxClass, now).then((rate) => ({ taxClass, rate }))
            )
        ),
        taxRulesService.countryRulesAt(now)
    ]).then(([classes, rules]) => ({
        taxClasses: classes.flatMap(({ taxClass, rate }) =>
            rate === undefined ? [] : [{ taxClass, rate }]
        ),
        categories: rules.allowedCategories.filter(
            (category): category is VatCategory => category !== 'S'
        ),
        exemptionReasons: rules.exemptionReasons.map(
            ({ key, text, vatex, naturaCode, legalReference }) => ({
                key,
                text,
                ...(vatex === undefined ? {} : { vatex }),
                naturaCode,
                legalReference
            })
        )
    }));
};
