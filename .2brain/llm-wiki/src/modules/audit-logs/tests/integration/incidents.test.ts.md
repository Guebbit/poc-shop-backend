---
source: src/modules/audit-logs/tests/integration/incidents.test.ts
source_sha256: b3139388df6fc8ffc084d168011386a5192987c1d2535e0478b23e8375898b35
context_sha256: ed23ce0b386ec1c0cd7480db174a1199f4ddc67c8e2571b01b868baa9a34e056
generated_at: 2026-12-19T11:22:12.550596+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/audit-logs/tests/integration/incidents.test.ts

## Purpose
Integration tests for the platform operator's audit read (the incidents search). They pin which audit rows the operator sees (an incident allow-list) and which are withheld (anything naming what a tenant's customers did). They also pin that IP addresses leave only as a keyed digest. The allowed and withheld actions are spelled out in full because a prefix rule alone would be wrong. Failed logins live under `auth.*`, and `system.user.*` carries customer ids.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `row(action, outcome, extra)`: builds a partial `AuditLogDocument` with defaults (`actorUserId: 'user-1'`, `actorRole: 'user'`, `actorScope: 'tenant'`, `timestamp: now`). `level` is `warn` for failures and `info` for successes.
- `seed(rows)`: creates one row per `[action, outcome]` pair.
- `seenByOperator()`: returns the sorted `action:outcome` strings from the operator's incidents search with no filters.
- **"what it shows"**: failure rows for these actions are returned:
  - `security.token.invalid_signature`, `security.forbidden`, `security.rate_limit_hit` and `security.reauth_required`
  - `auth.login`, `auth.two_factor.challenge_failed`, `auth.oauth.failed` and `auth.refresh_token.reuse_detected`
  - `system.webhook_subscription.auto_disabled`
- **"what it withholds"**:
  - A successful `auth.login` is hidden while the failed one is shown.
  - Customer-facing and admin actions are hidden (`order.*`, `payment.confirmed`, `admin.*`, `system.user.erased` and `system.user.soft_deleted`, `auth.signup`, `auth.password.changed`, `access.role.assigned`).
  - A `security.forbidden` row whose metadata has `tenantRule: true` is hidden. The filter keys on that marker, not on `reason`, so an unmarked `role_protected` row is still shown.
  - `meta.totalItems` counts only incidents.
  - `until` still returns the older incident.
  - An `actor` filter typed in capitals still matches, and results stay inside the allow-list.
  - The operator's own filters are ANDed with the allow-list (`action: 'order.created'` returns nothing).
- **"addresses"**:
  - `ip` comes back as `hmac:` followed by 12 hex characters. The same address gives the same digest, different addresses give different ones, and the raw address never appears.
  - A row with no `ip` has no `ip` property.
  - The admin's own unfiltered search still returns the raw `ip`.

## Relationships
- `src/modules/audit-logs/service.ts`: its `auditLogService` is the code under test. Its incidents search is the operator read, and its plain `search` is the admin-read contrast.
- `src/modules/audit-logs/repository.ts`: its `auditLogRepository` seeds rows directly into the database.
- `src/modules/audit-logs/model.ts`: supplies the `AuditLogDocument` type for the row builder.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the test database lifecycle.

## Notes
- Timestamps are built relative to `Date.now()` rather than fixed dates. A TTL index drops rows older than the retention period, so fixed past dates could vanish.
- Rows are seeded concurrently with `Promise.all`, so results are sorted or order-independent before they are compared.
- The tenant-rule test relies on the `tenantRule` metadata marker, not on the `reason` string.
