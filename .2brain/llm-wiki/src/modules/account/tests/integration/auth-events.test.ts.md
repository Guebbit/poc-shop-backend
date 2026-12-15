---
source: src/modules/account/tests/integration/auth-events.test.ts
source_sha256: d15f941834c8e5596e081c4f0677e04e731c48517c6351a1e5da196739cc8f39
context_sha256: 80d97a981a8fecaa4b1a0db997498489f9553b8915620557b0ae1d42b0a644d5
generated_at: 2026-12-14T11:46:19.038287+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/auth-events.test.ts

## Purpose
Integration tests that check what the account module's auth flows write to the audit trail and metrics. They cover refused one-time link tokens and failed logins. Rejected tokens are recorded as `auth.*` events, not `security.*`, because a customer with a stale link is the usual cause. The failed-login target is a normalised keyed digest of the email, so a spray of attempts cannot hide behind letter case.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `auditSpy`: a `jest.spyOn(auditLogger, 'log')` spy installed in `beforeEach` with a no-op implementation that returns the logger. It is restored in `afterEach`, which also resets to real timers.
- `Entry`: the shape of an audit entry as the logger receives it (`action`, optional `targetId`, optional `metadata`).
- `entries()`: returns the third argument of every `auditLogger.log` call, cast to `Entry`.
- `rejectedFlows()`: returns the `metadata.flow` of every `AUTH_ONE_TIME_TOKEN_REJECTED` entry.
- `describe('an unknown one-time token')`:
  - A parameterised case posts a never-issued token to five endpoints: `password_reset`, `email_verify`, `email_change`, `email_change_undo` and `account_restore`. It expects a 422, exactly one rejected entry carrying that flow, and `authOneTimeTokenRejectedTotal` equal to 1 for that flow label.
  - An expired reset token (planted with a 60s TTL, then the clock advanced 1h) is audited as `password_reset`.
  - A mismatched `password`/`passwordConfirm` pair records no rejected-token entry.
- `describe('a failed login')`:
  - The target is `pseudonymise('log', 'victim@example.com')` for the input `'  Victim@Example.COM '`. The raw address never appears anywhere in the serialised entries.
  - A non-string email (`{ $ne: '' }`) is still audited but has no `targetId`.
  - A body with an unknown field (`role`) returns 422 even with correct credentials. The failure is still audited with the pseudonymised target.

## Relationships
- `@infrastructure/adapters/logger`: supplies `auditLogger`, which is spied on to capture entries.
- `@infrastructure/security/pseudonymise`: `pseudonymise` computes the expected `targetId` digest.
- `@modules/account/audit`: supplies `accountAuditActions` (`AUTH_ONE_TIME_TOKEN_REJECTED`, `AUTH_LOGIN`) used to filter entries.
- `@modules/account/metrics`: supplies `authOneTimeTokenRejectedTotal`, which is reset and read in the token tests.
- `../factories` (account): `plantToken` inserts a password token with a TTL.
- `@modules/users/tests/factories`: `createUser` and `PLAIN_PASSWORD`.
- `@tests/http`: `api()` is the HTTP client used to call the endpoints.
- `@tests/clock`: `freezeDate` and `advanceDate` simulate token expiry.
- `@tests/setup-test-db`: `setupTestDb` sets up the database.
- The neighbour `tests/support/api.ts` is not imported directly. The test reaches the HTTP client through the `@tests/http` alias.

## Notes
- The contract bodies are strict, so only the password-reset request carries the password fields. Extra keys cause a 422.
- In the unknown-field login test, the failure is recorded before the stray key refuses the request.
- `jest.useRealTimers()` in `afterEach` undoes the frozen clock from the expiry test.
