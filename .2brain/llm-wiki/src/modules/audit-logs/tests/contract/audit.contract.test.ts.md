---
source: src/modules/audit-logs/tests/contract/audit.contract.test.ts
source_sha256: 9cb5101367bbf78bdd43bcf2f7bfca08376db5d28c15ab62952e32e548fb4a73
context_sha256: 2d24f479fe44b3ca7e3e807a1248fe2458072c1c028372004bcc3ab1760315cb
generated_at: 2026-12-14T12:14:50.423400+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/tests/contract/audit.contract.test.ts

## Purpose
Contract tests for the two routes the audit-logs module owns: `GET /audit` (admin-facing audit log query) and `GET /account/consultations` (a customer-facing list of staff consultations of their account). The tests run against the real HTTP API and a test database. They seed rows directly into the audit log store and check status codes, response shape, and filter semantics.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `authenticateInRole(role)`: creates a verified user in a preset role with `createUser`, then logs in through the real login route with `loginBearer`. It exists because `authenticateAs` only spells `owner`/`user`. It returns `{ user, bearer }`.
- `describe('GET /audit')`: logs in as `admin` and covers these cases:
  - Filtering by `actor` and `target`.
  - `subject` matched case-insensitively. The test asserts that the uppercased id differs from the original, and checks both the page and `meta.totalItems`.
  - `action` compared exactly: `ADMIN.USER.BANNED` returns 0 rows in both the page and the total.
  - `credential` filter: returns only the rows made by one API key.
  - 422 responses for these inputs:
    - A whole API key in `credential` (the filter takes the 11-character public name).
    - A repeated `credential`.
    - A repeated scalar filter such as `since`.
    - A `since` or `until` value that is invalid or date-only.
    - A repeated `until`.
    - An `outcome` outside success/failure.
  - `until` filtering: returns only the older row.
- `describe('GET /account/consultations')`:
  - A customer sees items with exactly the keys `purpose`, `targetId`, `targetType`, `timestamp`, plus a positive `windowDays`. The staff user id, credential id, IP and user agent must not appear anywhere in the response body.
  - `pageSize=0` returns 422.
  - An API key holding `read:AuditLog` gets 401, because this list belongs to a person.

## Relationships
- `src/modules/audit-logs/repository.ts`: imported as `auditLogRepository`; its `create` method seeds audit rows directly, bypassing the API.
- `src/modules/users/tests/factories.ts` (`createUser`): creates the users who log in.
- `tests/support/http.ts` (`api`, `authenticateAs`, `loginBearer`): the request client and login helpers.
- `tests/support/contract.ts`: imported only for its side effects.
- `tests/support/credentials.ts` (`credentialHolding`): produces an API-key secret with the given scopes for the 401 test.
- `tests/support/setup-test-db.ts` (`setupTestDb`): database lifecycle for the suite.
- `tests/support/api.ts`: not directly imported by this file.

## Notes
- The `until` test builds timestamps relative to `Date.now()` instead of fixed dates, because a TTL index drops rows older than the retention period.
- `since` and `until` must be full timestamps. Date-only values are rejected with 422.
- Repeated query parameters are rejected with 422 instead of one value being picked silently.
