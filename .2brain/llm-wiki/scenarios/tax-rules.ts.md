---
source: scenarios/tax-rules.ts
generated_at: 2026-12-19T10:35:52.725461+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/tax-rules.ts

## Purpose
Supplies the `tax-rules` module's slice of the demo dataset: the shop country's starting VAT rates and country rules, written the same way `tax-rules:bootstrap` writes them. Orders can't be placed without them, so the `blank` scenario seeds them too. Deleting the module deletes this file with it.

## Key elements
- `moduleFixture` (exported): `{ seed: seedTaxRules, baseline: true }`. This is the module's entry in the `shop` fixture table. `baseline: true` means `blank` seeds it as well.
- `seedTaxRules` (internal): calls `taxRulesService.bootstrap(shopCountry())`. It flattens the per-kind `written` counts into a list of `SeedOutcome`s.
- `outcomesOf(written)` (internal): returns `['skipped']` when a kind wrote 0 entries. Otherwise it returns one `'created'` for each entry written.

## Relationships
- `scenarios/seed.ts`: provides the `SeedOutcome` type, imported as a type only.
- `src/modules/shop/index.ts`: `shopCountry()` supplies the country whose defaults are seeded.
- `src/modules/tax-rules/index.ts`: `taxRulesService` is imported from here, and its `bootstrap` does the actual writing.

## Notes
- Seeding is idempotent. Each kind that already has entries is reported as a single `'skipped'`, so a rerun adds nothing.
- `npm run regenerate` picks up `moduleFixture` from this file into a generated fixture table (`scenarios/module-fixtures.generated.ts`). Don't edit that table by hand. Adding or removing this file changes it on the next run.
