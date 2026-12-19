---
source: src/modules/tax-rules/tests/integration/country-rules.test.ts
source_sha256: 9dda715fd9f1dd815a0e8f04fc6e1dbdd5942cb29e4d98e2fadfbf8a5d7e88d2
context_sha256: c5bc100b72a7f733b61c4acffc742a40ef273c6b482c57ec860b48a8d34aad5f
generated_at: 2026-12-19T12:21:11.358452+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/tests/integration/country-rules.test.ts

## Purpose
Integration tests for the tax-rules module's country rules. These are the allowed VAT categories with an optional stamp-duty rule (dated country-setting entries) and the exemption reasons (dated entries per key). The tests cover the admin HTTP endpoints that add and list entries. They also cover `taxRulesService.countryRulesAt`, which answers what is in force on a given day. The file checks the "add-only, never before today, newest entry for a key and day wins" discipline described in its header.

## Key elements
- **`noonOf(day)`**: returns an instant at noon of a shop day, built from `startOfShopDay` plus 12 hours.
- **`STAMP`**: a recognisable stamp rule (`threshold`, `amount`, `naturaCodes`).
- **`reason(overrides)`**: builds an exemption-reason body (`key` `art_10`, text, `naturaCode` `N4`, `legalReference`, `validFrom` today), with overrides.
- **`POST /tax-rules/country-settings`**:
  - Returns 201 with the categories, stamp, `validFrom` and `createdBy`.
  - A country with no stamp duty gets an entry with no `stamp`.
  - Returns 422 and stores nothing for a category outside S/Z/E, an empty category list, or a `validFrom` before today.
  - Emits one audit event with `ADMIN_COUNTRY_SETTING_CREATED` and target type `country_setting`.
- **`POST /tax-rules/exemption-reasons`**:
  - Returns 201 with the key, `vatex`, Natura code, legal reference and `createdBy`.
  - Returns 422 and stores nothing for a key with spaces, a missing legal reference, or a past `validFrom`.
  - Emits an audit event with `ADMIN_EXEMPTION_REASON_CREATED` and target type `exemption_reason`.
- **`countryRulesAt`**:
  - Returns empty `allowedCategories` and `exemptionReasons` when nothing has been added.
  - A later-dated setting applies only from its start day.
  - The newest reason for a key and day wins, and other keys stay separate.
  - A replacement reason takes over only from its own `validFrom`.
- **`GET /tax-rules/exemption-reasons` and `/tax-rules/country-settings`**: return 200 with `items` ordered by newest `validFrom` first.

## Relationships
- Mocks `@infrastructure/observability/audit` (`src/infrastructure/observability/audit.ts`) with `auditPortMock()` from `@tests/ports`, and uses `observePort` to assert the audit calls.
- Uses `startOfShopDay` from `@modules/shop` (`src/modules/shop/index.ts`) to compute shop-day instants.
- Uses `taxRulesAuditActions` from `../../audit`, `taxRulesService` from `../../services`, and `dayFromToday` from `../factories`.
- Test infrastructure comes from `@tests/*` helpers: `setupTestDb`, `api`, `authenticateAs`, `testCallerContext`, and `@tests/contract`.
- The other listed neighbors (payments, returns, delivery, inventory, account) are not imported here. They look related only through shared test conventions such as the audit port mock.

## Notes
- Admin-only: the HTTP tests authenticate as `admin`.
- Setup calls `setupTestDb()`, and `afterEach` runs `jest.clearAllMocks()`.
- The rejection tests check the 422 and then read `countryRulesAt` to confirm nothing was stored.
- The "newest wins" tests add several entries on the same day, so ordering within a day depends on insertion order.
