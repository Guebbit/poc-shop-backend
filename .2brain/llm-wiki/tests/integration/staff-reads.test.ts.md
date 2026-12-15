---
source: tests/integration/staff-reads.test.ts
source_sha256: 8068b1ceb2ed33a0c9f6703e8683fe32d21a2a98c5c4f841d97c25764ced4cd8
context_sha256: e4bc2b2bc2fe6b370ff5138e73a27bbd3135a42b90651bf17f63fd48c6cac282
generated_at: 2026-12-14T15:51:10.336159+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/staff-reads.test.ts

## Purpose
Integration tests, run over real HTTP, for the audit trail of staff reads. When staff open someone else's record through a detail route, an `admin.<resource>.viewed` entry is logged. Nothing is logged when a customer reads their own record, when a staff member reads their own, or when a list is fetched. It also checks that the person whose record was opened sees the consultation in their own data export and on their account screen. Orders, returns and tasks are covered in `staff-reads-shop.test.ts`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `auditSpy`: a `jest.spyOn(auditLogger, 'log')` mock installed in `beforeEach` and restored in `afterEach`. `afterEach` also awaits `settleInlineExports()` and then `emptyFileSandbox` to clean up files written by export tests.
- `viewed()`: filters the spy's calls (the third argument is the `Entry`) down to actions matching `admin.<word>.viewed`.
- `waitForStoredRead(subjectId)`: polls `auditLogRepository.search` (up to 50 tries, 20 ms apart) until a row for that subject is stored. It throws if none appears.
- `waitForStoredAction(action)`: the same polling, but keyed on the action and returning the first stored row.
- `describe('GET /users/{id}')` covers these cases:
  - an admin opening a customer is recorded, with actor, target and subject set;
  - an admin opening their own account is not recorded, including when the id is typed in capitals;
  - a key (credential holding `read:User`) opening its minter's account is recorded;
  - an id typed in capitals is recorded under the stored lowercase spelling;
  - listing `/users` is not recorded.
- `describe('the person whose record staff opened')` covers these cases:
  - the customer's data export has a `consultations.entries` item with the purpose `'handling your account'` and no staff id;
  - `/account/consultations` lists the consultation only for the customer. It is empty for another customer, for the staff member's own read, and for the staff member's own screen;
  - a consultation made through a capitalised id is found in the export.

## Relationships
- `tests/support/http.ts` (imported as `@tests/http`) provides `api()`, `authenticateAs` and `authenticateAsRole`.
- `tests/support/setup-test-db.ts` provides the database lifecycle through `setupTestDb()`.
- `src/infrastructure/adapters/logger.ts`: the file imports `auditLogger` from it and spies on that emitter.
- `src/modules/audit-logs/repository.ts`: `auditLogRepository` and `AUDIT_SORT` are used to confirm that rows were persisted.
- `src/infrastructure/persistence/create-repository.ts`: supplies `UNSCOPED`, passed to the repository searches.
- `tests/support/credentials.ts`: `credentialHolding` and `credentialOf` create an API key and resolve its minter.
- `src/modules/account/services/export.ts`: `settleInlineExports` is awaited during cleanup.
- `tests/support/account-export.ts`: `requestAndDownloadExport` fetches the export data.
- `tests/support/file-sandbox.ts`: `emptyFileSandbox` clears files the export wrote.
- `tests/support/api.ts` is listed as a neighbour, but this file does not import it directly.

## Notes
- The audit write is fire-and-forget, so the request does not await it. Tests that read stored rows must poll first, and `waitForStoredAction` is used so a wrong spelling fails on its value rather than on a timeout.
- Capital-letter id tests first assert that `id.toUpperCase() !== id`. A letterless id would pass unchanged and prove nothing.
- `auditSpy.mockClear()` is called after setup and before the request under test, so setup traffic does not pollute `viewed()`.
- The test comment notes the export test writes a file into the private store, and each test must remove every file it causes.
