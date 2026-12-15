---
source: src/modules/api-keys/tests/integration/sessions-revoked-outbox.test.ts
source_sha256: 12518eaf9d4f863aa4161632262c09d4e2b9edc288316d4af5b0984435f62506
context_sha256: 5fe6407517a2ea8a78f8fd3d19cf74a5be604b33580fa216c439f2a9c96497c3
generated_at: 2026-12-14T12:12:17.483771+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/tests/integration/sessions-revoked-outbox.test.ts

## Purpose
Integration test verifying that the `account.sessions_revoked` event is delivered through the transactional outbox. The event commits with the credential write and epoch bump. If the `api-keys` consumer fails, the relay retries it instead of the failure being logged and dropped. Tests run over HTTP, using the real password-reset and logout-everywhere flows.

## Key elements
- **Audit port mock**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`. A spy would not work because `recordAudit` closes over its own module's `emitAuditEvent`. `mockEmitAuditEvent` types the mocked emitter.
- **`compromiseAudits()`**: filters emitter calls to `system.api_keys.revoked_on_compromise` events.
- **`adminWithKey()`**: creates a verified admin user and mints a read-only API key (`read:WebhookSubscription`, 7-day expiry) through the `mint` service. It also logs in over HTTP, and returns `{ user, bearer, secret }`.
- **`resetWith(token)`**: POSTs `/account/password/reset/confirm` with the replacement password.
- **`makeDue()`**: sets `nextAttemptAt` to epoch on all outbox rows so the next relay pass skips backoff.
- **`pendingRows()`**: queries pending `account.sessions_revoked` outbox rows.
- **Test cases**:
  1. A throwing `revokeMany` leaves the row pending. After `makeDue()`, `relayOutbox()` publishes it and the key is revoked.
  2. `DELETE /account/sessions` (logout everywhere) follows the same fail-then-retry path.
  3. If `outboxEventModel.create` fails, the reset returns a status of 400 or higher, no outbox row exists, and the old password still logs in. This shows the rollback is atomic.
  4. After the row is reset to `pending` and the relay runs again, there is still exactly one compromise audit. A redelivery revokes nothing twice.

## Relationships
- `@kernel/outbox`: provides `outboxEventModel`, `relayOutbox`, and `settleOutboxNudges`. The tests drive and inspect the outbox directly.
- `@modules/api-keys/module`: `onRegistered?.()` is called at load to install the credential resolver, as a real boot does.
- `@modules/api-keys/services/api-keys` (`mint`): creates the key.
- `@modules/api-keys/repository` (`apiKeyRepository`): its `revokeMany` is spied on to simulate a consumer failure.
- `@kernel/access/tenant` (`DEPLOYMENT_TENANT_ID`), `@kernel/permissions` (`permissionsOfRole`), and `@types` (`TenantCallerContext`): used to build the caller context passed to `mint`.
- `@modules/users/tests/factories`: `createUser`, `PLAIN_PASSWORD`, and `REPLACEMENT_PASSWORD`.
- `@modules/account/tests/factories`: `plantToken` seeds password-reset tokens.
- `@tests/http` (`api`), `@tests/setup-test-db`, `@tests/environment` (`setEnvironment`), and `@tests/credentials` (`credentialOf`): the HTTP client, DB lifecycle, environment setup, and credential lookup used to check whether a key is still live.
- `@infrastructure/observability/audit`: mocked so the tests can count compromise audits.

## Notes
- `setEnvironment({ NODE_MAIL_TRANSPORT: 'log' })` runs before each test, and `afterEach` calls `jest.restoreAllMocks()` to undo the spies.
- Each test calls `settleOutboxNudges()` after the HTTP request, so any opportunistic relay triggers finish before assertions.
- The failure injection uses `mockRejectedValueOnce`, so only the first `revokeMany` or `create` call fails and the retry succeeds.
