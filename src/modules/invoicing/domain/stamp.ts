/**
 * @module
 * The stamp duty frozen on a document: the VAT-free amount of the lines whose Natura code the
 * country's stamp rule names, against the rule's threshold. Pure: the rule is the country's data
 * (`tax-rules`), never a constant here. N3.1 and N3.2 are in no default rule, so they are never stamped.
 *
 * A sale record and its credit record carry no stamp. Whether they are a "conto o simile documento"
 * for the stamp is a question for the shop's commercialista (see `docs/use-the-shop/before-you-sell.md#ask-your-commercialista`).
 */

import { addMoney, NO_MONEY, scaleMoney, toMinorUnits } from '@domain-primitives/money';

/** The country's stamp rule, as `tax-rules` publishes it. */
export interface StampRule {
    threshold: string;
    amount: string;
    naturaCodes: readonly string[];
}

/**
 * The stamp a document freezes, or nothing.
 *
 * @param lines - the document's lines, each with its frozen rate and Natura code
 * @param rule - the stamp rule in force on the document's day; none means nothing is frozen
 * @param currency - the document's currency
 * @returns `{ amount }` when the VAT-free amount of the matching lines passes the threshold
 */
export const stampOf = (
    lines: readonly {
        quantity: number;
        unitPrice: string;
        taxRate: number;
        naturaCode?: string | undefined;
    }[],
    rule: StampRule | undefined,
    currency: string
): { amount: string } | undefined => {
    if (!rule) return undefined;
    const vatFree = addMoney(
        NO_MONEY,
        ...lines
            .filter(
                (line) =>
                    line.taxRate === 0 &&
                    line.naturaCode !== undefined &&
                    rule.naturaCodes.includes(line.naturaCode)
            )
            .map((line) => scaleMoney(toMinorUnits(line.unitPrice, currency), line.quantity))
    );
    return vatFree > toMinorUnits(rule.threshold, currency) ? { amount: rule.amount } : undefined;
};
