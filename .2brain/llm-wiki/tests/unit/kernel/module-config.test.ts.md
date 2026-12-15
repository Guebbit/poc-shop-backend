---
source: tests/unit/kernel/module-config.test.ts
source_sha256: 6be91edf6439c6452b08df5df05976387553f0a6937c3644084a7c42ddcd92db
context_sha256: 7aa4a81116ef5dab59cf954682bd8c31a51c79cb504221b1fad97449efe7249e
generated_at: 2026-12-14T16:33:07.895874+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/module-config.test.ts

## Purpose
Unit tests for `assertModuleConfig`, the boot gate that refuses to start a misconfigured deployment. The file covers the *collecting* side: what each module and the app tier contribute, and that a single refusal names every offender. Message wording and grouping belong to `assertConfigIn` (tested in `tests/unit/infrastructure/config/define.test.ts`). App-owned variables (`NODE_URL`, SMTP, provider selectors) are tested against `APP_CONFIG_SLICES` in `tests/unit/app/config.test.ts`, because the kernel must not name modules or adapters.

## Key elements
- `configure()` — sets `NODE_ENV=development` so presence and cross-field rules actually run.
- `moduleRequiring(name, variable, minLength)` — builds an `AppModule` whose single slice requires one `secret` variable with a `change-me` placeholder.
- `failing(name, message)` — builds an `AppModule` whose slice `check` returns one fixed message.
- `describe('module-declared slices')` — covers:
  - placeholder values are rejected;
  - all offenders are reported at once (`SECRET.*SECRET_TWO`);
  - comma-separated key rings are checked member by member (a placeholder member fails; a trailing comma is tolerated; a value of only commas is refused);
  - a `minLength` of 0 allows an unset variable but not the placeholder.
- `describe('the environment that skips the presence rules')` — with `NODE_ENV=test`, nothing is enforced even when the variable is unset.
- `describe('appSlices …')` — a caller-supplied slice is folded into the same refusal as module slices, and its `check` runs alongside the modules' checks.
- `describe('a module’s rate-limit budgets')` — `configSlicesOf` turns a module's `rateLimits` into a `demo-rate-limits` slice. A non-integer ceiling (`BUDGET_MAX='20/min'`) is refused even under `NODE_ENV=test`. A module with no budgets yields `[]`.

## Relationships
- Tests `assertModuleConfig` and `configSlicesOf` from `src/kernel/module-config.ts`.
- Builds slices with `defineConfig` (`src/infrastructure/config/define.ts`) and the `secret`/`text` field helpers (`src/infrastructure/config/fields.ts`).
- Uses the `AppModule` type from `src/kernel/registry.ts` and `RateLimitBudget` from `src/types` (`src/types/rate-limit-budget.ts`).
- Uses `withoutEnvironmentInThisFile` and `setEnvironment` from `tests/support/environment.ts` (imported as `@tests/environment`) to isolate `NODE_ENV`, `SECRET`, `SECRET_TWO`, `CALLER_OWNED` and `BUDGET_MAX`.

## Notes
- Every presence case must move `NODE_ENV` off `test` first. Presence and cross-field rules short-circuit under `test`, so a case that skipped this would assert nothing.
- The rate-limit integer check is the exception: it still fires under `NODE_ENV=test`.
- Several multi-offender assertions use order-insensitive regexes (`A.*B|B.*A`). The `SECRET.*SECRET_TWO` assertion is order-sensitive.
