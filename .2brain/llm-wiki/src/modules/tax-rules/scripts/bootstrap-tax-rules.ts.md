---
source: src/modules/tax-rules/scripts/bootstrap-tax-rules.ts
source_sha256: 6d66d345ea8a639b97ab5c1945bf93f0ba9e7b19a9cb59b9d470e16f46a9967f
context_sha256: 6f8c1e18ef98d4ed11e61b28fd0a21776728dde2529a5d97cb55a6cebd961872
generated_at: 2026-12-19T12:19:51.227629+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/scripts/bootstrap-tax-rules.ts

## Purpose
A deploy-time CLI script (`npm run tool -- tax-rules:bootstrap`) that gives a fresh database its starting VAT rates and country rules. It seeds from the shop country's defaults (`defaults.countries.yaml`), acting as the system actor. Each kind is written only while it has no entries, so re-running adds nothing. Once any entry exists, the staff's VAT screen owns that kind and editing the defaults file changes nothing here. It runs before `app`/`cron` start and after `access:bootstrap` (see `deploy:setup` in `package.json`).

## Key elements
- `main` (not exported): calls `startJob()`, then `taxRulesService.bootstrap(shopCountry())`, then logs the outcome.
  - If the result has `known` false, it logs a warning that there are no starting VAT values for the country. The warning tells the operator to add rates and rules on the VAT screen before the first sale.
  - Otherwise it logs an info line with the counts written: `rates`, `exemptionReasons` and `countrySettings`. It also notes that a kind that already had entries was left alone.
- `void runScript(undefined, main, stopDatabase)`: the entry point. It runs `main` and uses `stopDatabase` as the cleanup step.
- Side-effect imports at the top: `@infrastructure/config/dotenv` and `@infrastructure/runtime/mongoose-boot`.

## Relationships
- `scripts/run-script.ts`: provides `runScript`, which wraps `main`. The `undefined` first argument marks this as a deploy-time setup script, not a `docker/crontab` job. A comment in this file says `runScript` never rejects.
- `src/infrastructure/runtime/database.ts`: provides `startJob` (connects) and `stopDatabase` (the cleanup callback).
- `src/infrastructure/runtime/mongoose-boot.ts`: imported for its side effects only. It must load before any model, because Mongoose defaults are read when the schema is built.
- `src/infrastructure/config/dotenv.ts`: imported for its side effects to load environment config.
- `src/infrastructure/adapters/logger.ts`: provides `logger`, used for the warn and info messages.
- `src/modules/shop/index.ts` (and `service.ts`): `shopCountry()` supplies the country whose defaults are used. Only the `index.ts` import is visible in this file.
- `src/modules/tax-rules/services/index.ts`: provides `taxRulesService`, whose `bootstrap` does the seeding.

## Notes
- Import order matters: `dotenv` and `mongoose-boot` must come before any model-loading import.
- The script is idempotent per kind: it seeds only kinds with zero entries.
- Documentation is in `docs/modules/tax-rules.md#starting-values`.
