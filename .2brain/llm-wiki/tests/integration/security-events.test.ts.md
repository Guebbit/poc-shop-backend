---
source: tests/integration/security-events.test.ts
source_sha256: b67b40153f87602082cfbf9ccf1519ad18c0c3aa2accf0e272b396d7728a6a22
context_sha256: ae295e518898630384d544b725624ef653a8490da44ccf68986c03f6ce41ff46
generated_at: 2026-12-14T15:49:56.422344+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/security-events.test.ts

## Purpose
Integration test that drives the real app over HTTP to verify how credential refusals are audited and counted. Forged credentials (malformed or bad-signature JWTs, revoked or unknown `sk_` keys, wrong metrics token) are treated as attacks: a `security.*` audit action and a stored row. Expired sessions, missing credentials, and keys whose minter is suspended are only a log line (and, for expired tokens, a counter). The file has one test per event and also covers the redacted-path behavior.

## Key elements
- `setupTestDb()`: called once at module level to set up the test database.
- `auditSpy`: a `jest.spyOn(auditLogger, 'log')` spy, installed in `beforeEach` with a no-op implementation and restored in `afterEach`, which also resets to real timers.
- `audited(spy)`: maps spy calls to the audit entry (the third argument of each `log` call).
- `waitForStored(action)`: polls `auditLogRepository.search` (up to 50 times, 20 ms apart) until a row for `action` exists, because the audit write is fire-and-forget. It throws if no row ever appears.
- `storedSecurityActionsAfterFlush()`: asserts absence safely. It sends a forged bearer token, waits for that `SECURITY_TOKEN_MALFORMED` row, then returns all stored `security.*` actions.
- `describe` blocks:
  - **a refused bearer JWT**: malformed token, tampered signature, no credential (logged, not stored), a forged token stored as a row with `outcome: 'failure'`, and an expired token (counted in `staleCredentialsTotal` and logged with `reason: 'expired'`, not stored, token not leaked into logs).
  - **a refused `sk_` credential**: revoked key (`SECURITY_API_KEY_REVOKED`, with `actorCredentialId`), key whose minter is inactive (logged as `SECURITY_UNAUTHORIZED` with `reason: 'suspended'`, never stored, and it works again once the user is reactivated), well-formed but unminted key (invalid signature), and a path containing a key-like segment, which is stored and logged as `/sk_abcdefgh_[REDACTED]`.
  - **a wrong metrics token**: a guessed token on `/observability/metrics` is audited as `SECURITY_METRICS_TOKEN_INVALID`; a scrape with no token is not.

## Relationships
- `tests/support/http.ts` provides `api()` and `authenticateAs()`. `tests/support/credentials.ts` provides `credentialHolding()` for minting an `sk_` key.
- `tests/support/setup-test-db.ts`, `tests/support/clock.ts` (`freezeDate`, `advanceDate`) and `tests/support/environment.ts` (`withEnvironmentOverrides`, used to set `NODE_METRICS_TOKEN`) provide test infrastructure.
- `src/infrastructure/adapters/logger.ts`: exports `auditLogger`, whose `log` method is spied on to capture emitted audit entries.
- `src/infrastructure/observability/audit.ts` (`coreAuditActions`) and `src/modules/observability/audit.ts` (`observabilityAuditActions`) supply the expected action names.
- `src/infrastructure/observability/security-events.ts`: `staleCredentialsTotal` is reset and read to check the expired-session counter.
- `src/modules/audit-logs/repository.ts` (`auditLogRepository`, `AUDIT_SORT`) is used to read stored rows. `UNSCOPED` comes from `src/infrastructure/persistence/create-repository.ts`.
- `src/modules/api-keys/repository.ts` is used to look up and revoke keys. `src/modules/users/tests/factories.ts` provides `userRepository`, used to deactivate and reactivate users.

## Notes
- Because audit writes are asynchronous, absence of a stored row cannot be polled for. The flush helper makes the earlier writes observable first.
- Tests assert that neither the raw bearer token, the full `sk_` secret, nor the secret part of a key-bearing path appears in logged or stored data.
- The guard sees `request.path` relative to its router, so the stored route is `/sk_abcdefgh_[REDACTED]`, not `/users/...`.
- The `storedSecurityActionsAfterFlush` helper calls `auditLogRepository.search` with a different argument shape (`{}`, a regex filter, sort) from `waitForStored` (`{ action }`, `UNSCOPED`, sort), while the other tests pass `{}` as the second argument.
