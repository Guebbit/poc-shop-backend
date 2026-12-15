---
source: src/modules/locales/tests/integration/update-audit.test.ts
source_sha256: 0e2f6fd726e79fba5c4fef53d81576ae31c411e02a51a84cf296dcd0fb6c5ff3
context_sha256: ab4f4bc00ea22ca1480da9350b38a0eba37de5a17f13535aa9a84283d74ce955
generated_at: 2026-12-14T12:56:40.278210+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/integration/update-audit.test.ts

## Purpose
Integration tests that pin down what the locale service writes to the audit trail. A language's display fields are recorded by value (old and new). An entry's text is never recorded: only its key and the fact that `value` changed. The audit trail is not meant to be a second copy of the dictionary.

## Key elements
- **`jest.mock('@infrastructure/observability/audit', ...)`** replaces the audit port with `auditPortMock()` from `@tests/ports`. It is a replacement, not a spy.
- **`setupTestDb()`** sets up the test database. `afterEach` calls `jest.restoreAllMocks()`.
- **`metadataOf(spy, action)`** finds the `emitAuditEvent` call whose `action` matches and returns its `metadata`.
- **`describe('localeService.updateLanguage …')`** expects `changes` with `{from, to}` for each display field that moved. The input is trimmed (`' Spanish '` becomes `'Spanish'`), and `direction` goes from `ltr` to `rtl`.
- **`describe('localeService.deactivateLanguage …')`** expects `changes.active` to go from `true` to `false`.
- **`describe('localeService.updateEntry …')`** expects `{ locale, app, entryKey, changedFields: ['value'] }`. The text is not included.
- **`describe('the language lifecycle …')`** covers three actions:
  - Create records `{ active: true }`.
  - Activate records `changes.active` going from `false` to `true`.
  - Remove records `{ removedEntries, removedTranslations }`. The test expects 1 and 0 after the cascade.
- **`describe('the entry lifecycle …')`** covers three actions:
  - Create and delete record `{ locale, app, entryKey }`.
  - Import (merge mode) records `{ mode, app, created, updated, removed, revision }`, with `revision` matched by `expect.any(Number)`.

## Relationships
- `@infrastructure/observability/audit`: the module under mock. `emitAuditEvent` is observed through `observePort`.
- `@modules/locales/audit`: supplies `localeAuditActions` (`ADMIN_LOCALE_CREATED`, `_UPDATED`, `_ACTIVATED`, `_DEACTIVATED`, `_DELETED`, `_ENTRY_CREATED`, `_ENTRY_UPDATED`, `_ENTRY_DELETED`, `_ENTRY_IMPORTED`), which the tests use to select rows.
- `@modules/locales/services`: `localeService` is the code under test (`createLanguage`, `updateLanguage`, `activateLanguage`, `deactivateLanguage`, `removeLanguage`, `createEntry`, `updateEntry`, `removeEntry`, `importEntries`).
- `@modules/locales/factories` and `@modules/locales/repository`: `makeLocale` and `makeLocaleEntry` build records, which `localeRepository` and `localeEntryRepository` persist as test data.
- `src/modules/locales/tests/unit/apps.fixture.ts`: provides the `FRONTEND` app constant.
- `@tests/ports` (`observePort`, `auditPortMock`), `@tests/callers` (`testCallerContext`) and `@tests/setup-test-db` (`setupTestDb`) are shared test support.

## Notes
- Each test calls `observePort(auditPort.emitAuditEvent)` before acting, then inspects the recorded call afterwards.
- Assertions use exact `toEqual` on `metadata`. Adding or removing a metadata field for any of these actions will fail the matching test.
