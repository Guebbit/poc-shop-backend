---
source: src/modules/audit-logs/tests/integration/incidents.test.ts
source_sha256: b3139388df6fc8ffc084d168011386a5192987c1d2535e0478b23e8375898b35
context_sha256: ed23ce0b386ec1c0cd7480db174a1199f4ddc67c8e2571b01b868baa9a34e056
<<<<<<< HEAD
generated_at: 2026-12-14T12:15:04.766258+00:00
=======
generated_at: 2026-12-19T06:21:38.599979+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/tests/integration/incidents.test.ts

## Purpose
<<<<<<< HEAD
Integration tests for the platform operator's audit read, `auditLogService.searchIncidents`. They pin which audit rows the operator sees (an explicit allow-list of action/outcome pairs) and which are withheld (anything naming what a tenant's customers did). They also check that IP addresses leave only as a keyed digest. The allow-list is spelled out action by action because a prefix alone would be wrong. Failed logins live under `auth.*`, and `system.user.*` carries customer ids.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `row(action, outcome, extra)`: builds a partial `AuditLogDocument`. Defaults are actor `user-1`, role `user`, scope `tenant`, timestamp now, and level `warn` for failures or `info` for successes. `extra` overrides any field.
- `seed(rows)`: creates one row per `[action, outcome]` pair through the repository.
- `seenByOperator()`: calls `searchIncidents({})` and returns the sorted `action:outcome` strings.
- **"what it shows"**: the allowed set is `security.token.invalid_signature`, `security.forbidden`, `security.rate_limit_hit`, `security.reauth_required`, `auth.login` (failure), `auth.two_factor.challenge_failed`, `auth.oauth.failed`, `auth.refresh_token.reuse_detected` and `system.webhook_subscription.auto_disabled`. All are failure outcomes.
- **"what it withholds"**:
  - A successful `auth.login`, even though the failed one is shown.
  - Customer and admin activity: `order.*`, `payment.confirmed`, `admin.*`, `system.user.erased` and `system.user.soft_deleted`, `auth.signup`, `auth.password.changed`, `access.role.assigned`.
  - A `security.forbidden` row whose `metadata.reason` is `role_protected`. Rows with other reasons, or no metadata, are kept.
  - Totals: `meta.totalItems` counts only incidents, so it never leaks how much else exists.
  - Filters: an `until` filter keeps the older incident. An `actor` filter typed in capitals still matches. The operator's own filters (such as `action: 'order.created'`) are ANDed with the allow-list and never widen it.
- **"addresses"**:
  - `ip` comes back as `hmac:` followed by 12 hex characters. The same address gives the same digest, and different addresses give different ones.
  - A row with no address has no `ip` property.
  - The admin's `auditLogService.search({})` still returns the raw IP.

## Relationships
- `src/modules/audit-logs/service.ts`: the system under test, through `searchIncidents` (operator read) and `search` (admin read).
- `src/modules/audit-logs/repository.ts`: the exported `auditLogRepository` is used to seed rows directly, bypassing the service.
- `src/modules/audit-logs/model.ts`: supplies the `AuditLogDocument` type for the fixture helpers.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, the shared database setup for the suite.

## Notes
- Timestamps are built relative to `Date.now()`, never as fixed dates, because the TTL index drops rows older than the retention period.
- Tests that need to tell rows apart use unique `requestId` values.
- The actor-case test seeds a lowercase hex id and asserts that the uppercased form differs from the original, so the case-insensitive match is actually exercised.
=======
Integration tests for the platform operator's audit read, `searchIncidents`. They pin which audit rows the operator sees (an explicit incident allow-list, not a simple prefix match) and which are withheld because they name what a tenant's customers did. They also check that IP addresses leave only as a keyed digest.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `row(action, outcome, extra)`: builds a partial `AuditLogDocument` with default actor, scope, timestamp and level (`warn` for failure, `info` for success).
- `seed(rows)`: inserts one row per `[action, outcome]` pair.
- `seenByOperator()`: calls `searchIncidents({})` and returns the sorted `action:outcome` strings.
- **"what it shows"**: these are shown:
  - `security.*` refusals: `token.invalid_signature`, `forbidden`, `rate_limit_hit`, `reauth_required`.
  - Failed `auth.login`, `auth.two_factor.challenge_failed`, `auth.oauth.failed` and `auth.refresh_token.reuse_detected`.
  - `system.webhook_subscription.auto_disabled`.
- **"what it withholds"**: these are hidden:
  - A successful `auth.login`.
  - Order, payment, admin, `system.user.*`, signup, password-change and role-assignment rows.
  - A `security.forbidden` row whose metadata has `tenantRule: true`. Unmarked `role_protected` rows, and rows with other reasons or no metadata, are still shown.
  - Non-incident rows are left out of `meta.totalItems`.
  - An `until` filter keeps the older incident.
  - An `actor` filter in capitals still matches the actor, and the result stays inside the allow-list.
  - Caller filters are ANDed with the allow-list. Asking for `action: 'order.created'` returns nothing.
- **"addresses"**:
  - `ip` comes back as `hmac:` plus 12 hex characters. The same address gives the same digest, and different addresses give different ones.
  - A row with no address has no `ip` property.
  - The admin read (`search({})`) still returns the raw IP.

## Relationships
- `src/modules/audit-logs/service.ts`: the service under test. Its `searchIncidents` is the operator read, and its `search` is the admin read used as a contrast.
- `src/modules/audit-logs/repository.ts`: the repository used to seed rows directly through `create`.
- `src/modules/audit-logs/model.ts`: provides the `AuditLogDocument` type for the row builder.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, imported as `@tests/setup-test-db`.

## Notes
- Timestamps in the `until` test are computed relative to `Date.now()`. A comment says fixed dates would be dropped by the TTL index once older than the retention period.
- The tenant-rule filter keys on the `tenantRule` marker in metadata, not on `reason`.
>>>>>>> core
