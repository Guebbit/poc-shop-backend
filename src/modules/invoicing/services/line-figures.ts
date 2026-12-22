/**
 * @module
 * The net, VAT and gross each line of an issued document stands for, re-derived from the figures
 * frozen at issue: a rate row's VAT was rounded once on the row's whole taxable total, and a line's
 * share is its row's goods VAT (the row minus its shipping slice) spread over the row's lines, so
 * the lines add up to the frozen totals exactly (BR-CO-17).
 *
 * Two readers: the PDF prints each line, and the digital-sales count takes the net of the digital ones.
 */

import { subtractMoney, toDecimalString, toMinorUnits } from '@domain-primitives/money';
import { lineTaxFromRateTotals, rowKey, type LineTaxBreakdown } from '@modules/orders';
import { asTaxItems } from '../domain';
import type { FrozenTaxDocument } from '../model';

/**
 * @param document - the frozen lines, the rate rows, the shipping slices and the currency
 * @returns one figure set per line, in line order
 */
export const lineFiguresOf = (
    document: Pick<FrozenTaxDocument, 'lines' | 'taxSummary' | 'shippingByRate'> & {
        currency: string;
    }
): LineTaxBreakdown[] => {
    const { currency } = document;
    const shippingTaxAt = new Map(
        document.shippingByRate.map((row) => [rowKey(row.category, row.rate), row.taxAmount])
    );
    const goodsTaxByRow = new Map(
        document.taxSummary.map((row) => {
            const key = rowKey(row.category, row.rate);
            return [
                key,
                toDecimalString(
                    subtractMoney(
                        toMinorUnits(row.taxAmount, currency),
                        toMinorUnits(shippingTaxAt.get(key) ?? 0, currency)
                    ),
                    currency
                )
            ];
        })
    );
    return lineTaxFromRateTotals(asTaxItems(document.lines), currency, goodsTaxByRow);
};
