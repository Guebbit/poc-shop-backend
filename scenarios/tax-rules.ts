/**
 * @module
 * The `tax-rules` module's slice of the demo dataset: the shop country's starting VAT rates and
 * country rules, written the way `tax-rules:bootstrap` writes them. Without them no order can be
 * placed, so `blank` seeds them too. Deleting the module deletes this file with it.
 *
 * @see docs/build/demo-profile.md#how-a-scenario-is-built
 */

import type { SeedOutcome } from '@scenarios/seed';
import { shopCountry } from '@modules/shop';
import { taxRulesService } from '@modules/tax-rules';

/**
 * What one kind's seeding did: each entry written, or one skipped when the kind already had entries.
 * @param written - how many entries were written
 */
const outcomesOf = (written: number): SeedOutcome[] =>
    written === 0 ? ['skipped'] : Array.from({ length: written }, (): SeedOutcome => 'created');

/** Seed every empty kind from the shop country's defaults; a rerun adds nothing. */
const seedTaxRules = (): Promise<SeedOutcome[]> =>
    taxRulesService
        .bootstrap(shopCountry())
        .then(({ written }) => Object.values(written).flatMap((count) => outcomesOf(count)));

/**
 * This module's entry in the `shop` fixture table. Picked up by `npm run regenerate`
 * (`scenarios/module-fixtures.generated.ts`), so deleting this file deletes the entry.
 * `blank` seeds it too (`baseline`): a spec that places an order needs a rate in force.
 */
export const moduleFixture = { seed: seedTaxRules, baseline: true };
