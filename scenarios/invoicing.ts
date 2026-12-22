/**
 * @module
 * The `invoicing` module's slice of the demo dataset: the shop country's starting invoicing
 * settings, written the way `invoicing:bootstrap` writes them. Without an entry every sale is kept
 * as a sale record, so `blank` seeds it too. Deleting the module deletes this file with it.
 *
 * @see docs/build/demo-profile.md#how-a-scenario-is-built
 */

import type { SeedOutcome } from '@scenarios/seed';
import { shopCountry } from '@modules/shop';
import { invoicingService } from '@modules/invoicing';

/** Seed the starting entry while the store is empty; a rerun adds nothing. */
const seedInvoicing = (): Promise<SeedOutcome[]> =>
    invoicingService
        .bootstrapSettings(shopCountry())
        .then(({ written }) => [written === 0 ? 'skipped' : 'created']);

/**
 * This module's entry in the `shop` fixture table. Picked up by `npm run regenerate`
 * (`scenarios/module-fixtures.generated.ts`), so deleting this file deletes the entry.
 * `blank` seeds it too (`baseline`): a spec that pays an order reads the invoicing policy.
 */
export const moduleFixture = { seed: seedInvoicing, baseline: true };
