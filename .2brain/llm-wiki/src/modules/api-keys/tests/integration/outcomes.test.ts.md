---
source: src/modules/api-keys/tests/integration/outcomes.test.ts
source_sha256: e3ac2452e9a1149eee8a470e505cf8b362ccb4cbafbfca582b5476923bc95ab3
context_sha256: e56f0e475c38c896cd14fe57e0188f32560b157e86e457c1223e5f9a241ef54e
generated_at: 2026-12-14T12:11:30.205391+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/tests/integration/outcomes.test.ts

## Purpose
Integration suite that pins what the API-key (credential) service answers, audits and mails at the service level: listing, the one-year expiry ceiling, the wording of refusals, audit rows, and the locale of mails. The permission-subset rules live in `api-keys.contract.test.ts`. The HTTP-level contract suite is outside the mutation ruler, so this file checks the same outcomes by calling the service directly.

## Key elements
- **`mockOutbox`**: array that collects every mail queued, newest last. The `mock` prefix lets the hoisted `jest.mock` close over it.
- **`jest.mock('@infrastructure/adapters/mailer')`**: keeps the real module but replaces `enqueueEmail` with a mock that pushes `{to, subject, template, data}` into `mockOutbox`.
- **`jest.mock('@infrastructure/observability/audit')`**: swapped for `auditPortMock()` from `@tests/ports`. The comment says it is replaced rather than spied on, because `recordAudit` closes over its own module's `emitAuditEvent`.
- **`mockEmitAuditEvent`**: typed handle on the audit port's emitter.
- **`beforeEach` / `afterEach`**: `beforeEach` clears the outbox and the audit mock, calls `resetDomainEvents()`, then `registerModules(enabledModules)`. `afterEach` restores real timers and restores mocks.
- **Helpers**:
  - `IN_A_WEEK`: an expiry inside the ceiling.
  - `createRealUser(id, locale?)`: persists a user through `userRepository`.
  - `contextFor(userId, permissions?, tenantId?)`: builds a `TenantCallerContext` for a non-system, restricted tenant-scope caller. The default permission is `read:WebhookSubscription` and the default tenant is `TEST_TENANT_ID`.
  - `eventually(done)`: polls up to 2 seconds (40 × 50 ms) for mails the code under test does not await.
  - `auditedAs(action)`: filters the audit mock's calls by action.
  - `mintKey(context, name?)`: mints a key and returns its wire data, or throws.
  - `expireAt(id, date)`: edits a stored key's expiry directly through `apiKeyRepository`. This is needed because `mint` refuses past or too-far dates.
- **Test groups visible**:
  - *the one-year ceiling*: `latestExpiry` adds a calendar year, not 365 days, across a leap day. `mint` refuses a later expiry with a 422 `VALIDATION_ERROR` on `expiresAt`. A mint exactly at the ceiling succeeds, and one 1 ms past it fails.
  - *a past end date*: an expiry a day ago or exactly now is refused with "The end date must be in the future." and leaves no row, no `ADMIN_API_KEY_MINTED` audit and no mail. An expiry 1 ms after now is accepted.
  - *what a refusal says*: ungrantable permissions (e.g. `display:Order`) give a `VALIDATION_ERROR` whose `details.permissions` names them.
  - *listing*: results are newest first and scoped to the tenant. Each item has a status of `active`, `revoked`, `expired` or `suspended`. A revoked key is not reported as suspended when its minter is also banned. An ordering test follows, but the visible content stops there.

## Relationships
- Calls `latestExpiry`, `list`, `mint`, `revoke` and `findOwnApiKeys` from `services/api-keys`.
- Reads `apiKeysAuditActions` from `../../audit`.
- Reads and writes keys through `apiKeyRepository`.
- Seeds users with `userRepository` from `@modules/users/tests/factories`. It also uses `userService` from `@modules/users`.
- Wires the app the way production does: `registerModules(enabledModules)` from `src/modules.ts`, with `resetDomainEvents` / `emitDomainEvent` from `@kernel/events`.
- Imports `ACCOUNT_SESSIONS_REVOKED` from `@modules/account`. It also imports `logger` from `@infrastructure/adapters/logger`. Neither is used in the visible portion.
- Uses `TenantCallerContext` from `@types`. Shared test utilities are `setupTestDb`, `TEST_TENANT_ID` and `freezeDate`.

## Notes
- Time-dependent cases freeze the clock with `freezeDate`. `afterEach` calls `jest.useRealTimers()` to undo it.
- The "past end date" cases wait 100 ms before asserting that no audit or mail occurred, so a late asynchronous side effect would be caught.
- Tests branch with `if (result.success) throw ...` to narrow the result type before reading `status` and `errors`.
