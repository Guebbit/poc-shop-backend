---
source: src/modules/tax-rules/tests/integration/bootstrap.test.ts
source_sha256: 3f0fcac76bf22a2e5882ffd3e25e7f3703c649568e660a1acb490194b7a6f321
context_sha256: 1b38d694c02dab7134551df5c11c951fa0eeb4c916e51e06e5b1d1475ebcacc5
generated_at: 2026-12-19T12:20:56.365865+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/tests/integration/bootstrap.test.ts

## Purpose
Integration tests for the tax-rules bootstrap. Bootstrap writes a shop country's starting tax values as the system actor, one kind at a time, and only for a kind that has no entry at all. The tests check that a second run adds nothing and that a kind the staff has already started is left alone.

## Key elements
- `jest.mock('@infrastructure/observability/audit', ...)`: replaces the audit port with `auditPortMock()` from `@tests/ports`.
- `setupTestDb()` and `afterEach(() => jest.clearAllMocks())`: give each test a real test database and reset the mocks.
- `counts()`: a helper that runs `search({}, {})` on the tax-rate, exemption-reason and country-setting repositories. It returns `meta.totalItems` for each as `{ rates, exemptionReasons, countrySettings }`.
- Test cases in `describe('bootstrap')`:
  - **Empty database:** bootstrapping `'IT'` reports `known: true`. Each kind's count equals the length of the matching list in `defaultsFor('IT')`.
  - **Rated classes:** after bootstrapping, `rateFor(taxClass, new Date())` returns a defined rate for every class in `vatRules.ratedClasses`.
  - **System actor:** every tax rate row has `createdBy === 'system'`. The audit spy sees exactly one create event per entry across all three kinds (`ADMIN_TAX_RATE_CREATED`, `ADMIN_EXEMPTION_REASON_CREATED`, `ADMIN_COUNTRY_SETTING_CREATED`), and each has `actorRole === 'system'`.
  - **Idempotent:** a second run reports `written` as all zeros and leaves the counts unchanged.
  - **Staff-started kind:** an existing rate is added with `addRate({ taxClass: 'standard', rate: 0.5 })`. Bootstrap then writes 0 rates and more than 0 exemption reasons. Rates stay at 1, and `rateFor('standard', ...)` still returns 0.5.
  - **Unknown country:** `'ZZ'` reports `known: false` and writes nothing.

## Relationships
- Exercises `taxRulesService` (`bootstrap` and `rateFor`), imported through `src/modules/tax-rules/services/index.ts`.
- Reads state through `taxRateRepository`, `exemptionReasonRepository` and `countrySettingRepository` from `src/modules/tax-rules/repository.ts`.
- Uses `defaultsFor` from `src/modules/tax-rules/defaults.ts` as the expected counts.
- Uses `taxRulesAuditActions` from `src/modules/tax-rules/audit.ts` to filter audit events by action.
- Mocks `src/infrastructure/observability/audit.ts`. It spies on `emitAuditEvent` through `observePort` from `tests/support/ports.ts`.
- Uses `setupTestDb` from `tests/support/setup-test-db.ts`.
- Uses the `addRate` factory from `src/modules/tax-rules/tests/factories.ts` to preload a staff-created rate.

## Notes
- The audit mock factory uses `jest.requireActual` on `@tests/ports` inside `jest.mock`. This avoids a hoisting problem with top-level imports.
- The "credits every entry to the system" test checks `createdBy` on tax rates only. Exemption reasons and country settings are checked only through their audit events.
- The "empty database" test compares the counts against `defaults?.…length`. If `defaultsFor('IT')` returned `undefined`, the expected values would be `undefined` and the assertion would fail.
