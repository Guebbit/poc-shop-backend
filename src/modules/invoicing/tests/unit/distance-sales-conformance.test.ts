/**
 * @module
 * `cases/distance-sales.cases.yaml`, run against this backend: which line counts toward the EU-wide
 * threshold for cross-border digital sales. The PHP twin runs the same file.
 */

import { z } from 'zod';
import { describeCases, caseBase } from '@tests/cases';
import { vatRules } from '@modules/tax-rules';
import { countsTowardDigitalThreshold } from '../../domain';

/** One case: a line, its buyer and the seller, and whether it counts toward the EU-wide threshold. */
const distanceSalesCase = caseBase.extend({
    requiresShipping: z.boolean().optional(),
    buyerCountry: z.string().optional(),
    buyerHasVatNumber: z.boolean(),
    sellerCountry: z.string(),
    counts: z.boolean()
});

describeCases('invoicing/distance-sales', distanceSalesCase, (one) => {
    expect(
        countsTowardDigitalThreshold(
            {
                requiresShipping: one.requiresShipping,
                buyerCountry: one.buyerCountry,
                buyerHasVatNumber: one.buyerHasVatNumber,
                sellerCountry: one.sellerCountry
            },
            vatRules.euMembers
        )
    ).toBe(one.counts);
});
