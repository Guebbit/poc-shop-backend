/**
 * @module
 * The tax point: the day money arrived decides the VAT an order is invoiced at. `markPaid` re-rates
 * each line of the order on that day, keeping every line's gross (the shop absorbs the difference;
 * net and VAT are re-split from the new rate) and making its VAT category agree with the new rate.
 *
 * @see docs/modules/orders.md#the-tax-point
 */

import { taxRulesService, type VatClass } from '@modules/tax-rules';
import type { OrderDocument } from '../model';
import { frozenReason } from './snapshot';

/** The update one re-rating makes: what to set and what to remove, as dotted paths into the order. */
export interface TaxPointWrite {
    set: Record<string, unknown>;
    unset: string[];
}

/** A line that kept its taxed rate although its class is 0 % on the payment day: staff pick its category. */
export interface UnresolvedLine {
    productId: string;
    taxClass: VatClass;
    /** The shop day the class's 0 % entry started; absent for the zero class, which has no entry. */
    zeroSince?: string;
}

/** The fields of a line's frozen exemption reason; cleared when the line is taxed again. */
const REASON_FIELDS = [
    'vatExemptionReason',
    'vatexCode',
    'exemptionText',
    'naturaCode',
    'legalReference'
] as const;

/**
 * One line's share of the re-rating, added to `write` (or to `unresolved`).
 *
 * @param product - the line's frozen product
 * @param path - the dotted path of that product on the order
 * @param rate - the line's class rate on the payment day
 * @param rules - the country's rules on that day
 * @param write - what the order's update collects
 * @param unresolved - the lines staff must categorise
 */
const refreezeLine = (
    product: OrderDocument['items'][number]['product'],
    path: string,
    rate: number,
    rules: Awaited<ReturnType<typeof taxRulesService.countryRulesAt>>,
    write: TaxPointWrite,
    unresolved: UnresolvedLine[]
): void => {
    if (rate > 0) {
        write.set[`${path}.taxRate`] = rate;
        write.set[`${path}.vatCategory`] = 'S';
        write.unset.push(...REASON_FIELDS.map((field) => `${path}.${field}`));
    } else if (product.vatCategory === 'Z' || product.vatCategory === 'E') {
        write.set[`${path}.taxRate`] = rate;
        if (product.vatCategory === 'E' && product.vatExemptionReason)
            for (const [field, value] of Object.entries(
                frozenReason(product.vatExemptionReason, rules)
            ))
                write.set[`${path}.${field}`] = value;
    } else if (product.taxRate > 0 && product.taxClass) {
        unresolved.push({ productId: String(product._id), taxClass: product.taxClass });
    }
};

/**
 * Re-rate an order's lines on the day the money arrived.
 *
 * Per line, from its stored class: a rate above 0 makes it `S` and clears its reason; a rate of 0 on
 * a `Z` or `E` line keeps the category and re-reads the reason by its key; a rate of 0 on an `S`
 * line (nothing to pick a category from) keeps the checkout rate and category, and the line is
 * reported unresolved. A line with no stored class, or a class with no rate in force that day
 * (which the offline day check and checkout make impossible), is left as it is.
 * `allowedCategories` is never read: it is a product-form filter, not the law.
 *
 * @param order - the order being paid
 * @param at - the instant the money arrived
 * @returns the write to apply with the `paid` move, and the lines left unresolved
 */
export const refreezeAtPayment = (
    order: OrderDocument,
    at: Date
): Promise<{ write: TaxPointWrite; unresolved: UnresolvedLine[] }> =>
    Promise.all([
        Promise.all(
            order.items.map((item) =>
                item.product.taxClass
                    ? taxRulesService.rateFor(item.product.taxClass, at)
                    : Promise.resolve(undefined)
            )
        ),
        taxRulesService.rateFor('standard', at),
        taxRulesService.countryRulesAt(at)
    ])
        .then(([rates, standardRate, rules]) => {
            const write: TaxPointWrite = {
                set: standardRate === undefined ? {} : { standardTaxRate: standardRate },
                unset: []
            };
            const unresolved: UnresolvedLine[] = [];
            for (const [index, item] of order.items.entries()) {
                const rate = rates[index];
                if (rate !== undefined && item.product.taxClass)
                    refreezeLine(
                        item.product,
                        `items.${String(index)}.product`,
                        rate,
                        rules,
                        write,
                        unresolved
                    );
            }
            return { write, unresolved };
        })
        .then(({ write, unresolved }) =>
            Promise.all(
                unresolved.map((line) =>
                    taxRulesService
                        .rateStartedOn(line.taxClass, at)
                        .then((zeroSince): UnresolvedLine => ({
                            ...line,
                            ...(zeroSince === undefined ? {} : { zeroSince })
                        }))
                )
            ).then((lines) => ({ write, unresolved: lines }))
        );

/** What an order could not be priced on: a rate class or an exemption reason, and the day its first entry starts. */
export interface PricingGap {
    kind: 'rate' | 'reason';
    name: string;
    /** The shop day the first entry starts; `undefined` when there is none at all. */
    startsOn: string | undefined;
}

/**
 * Whether an order can be priced on a day (the day money is said to have arrived): a rate for each
 * line's class and for `standard`, and a reason in force for each line that stays at 0 % that day.
 * A line whose class is above 0 % that day becomes `S` and drops its reason, so its key is not
 * asked for; the category is never checked, since the payment re-rates it (`refreezeAtPayment`).
 *
 * @param order - the order about to be paid
 * @param at - the day asked about
 * @returns the first gap found, or `undefined` when the order can be priced
 */
export const pricingGapOn = (order: OrderDocument, at: Date): Promise<PricingGap | undefined> => {
    const classes: VatClass[] = [
        ...new Set<VatClass>([
            'standard',
            ...order.items.flatMap((item) => (item.product.taxClass ? [item.product.taxClass] : []))
        ])
    ];

    return Promise.all([
        Promise.all(classes.map((name) => taxRulesService.rateFor(name, at))),
        taxRulesService.countryRulesAt(at)
    ]).then(([rates, rules]) => {
        const missingRate = classes.find((_name, index) => rates[index] === undefined);
        if (missingRate !== undefined)
            return taxRulesService
                .firstRateDay(missingRate)
                .then((startsOn): PricingGap => ({ kind: 'rate', name: missingRate, startsOn }));
        const missingReason = order.items.find((item) => {
            const rate = rates[classes.indexOf(item.product.taxClass ?? 'standard')];
            return (
                rate === 0 &&
                item.product.vatCategory === 'E' &&
                item.product.vatExemptionReason !== undefined &&
                rules.exemptionReasons.every(
                    (reason) => reason.key !== item.product.vatExemptionReason
                )
            );
        })?.product.vatExemptionReason;
        return missingReason === undefined
            ? undefined
            : taxRulesService.firstReasonDay(missingReason).then((startsOn): PricingGap => ({
                  kind: 'reason',
                  name: missingReason,
                  startsOn
              }));
    });
};
