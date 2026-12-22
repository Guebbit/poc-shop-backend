/**
 * @module
 * The stamp-duty read: `invoicing` sums what its documents froze; the figures pass through as it
 * answers them, shaped for the contract.
 */

import { invoicingService } from '@modules/invoicing';
import type { StampDutyStats } from '@types';

/**
 * The year's stamp duty by quarter.
 * @param year - the shop-local calendar year
 */
export const getStampDutyStats = (year: number): Promise<StampDutyStats> =>
    invoicingService.stampDutyByQuarter(year).then(({ currency, quarters }) => ({
        year,
        currency,
        quarters
    }));
