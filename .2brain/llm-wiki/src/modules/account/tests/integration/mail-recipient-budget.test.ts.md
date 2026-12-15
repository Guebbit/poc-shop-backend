---
source: src/modules/account/tests/integration/mail-recipient-budget.test.ts
source_sha256: b6cf1c0fbabf8f0b4031c0b27a9202f23634923d8243edd451c1011e626fb35c
context_sha256: ba5331194d3a891aa12ff1b64814efaf99802da2519e7bb86ba00ec43f76894d
generated_at: 2026-12-14T11:50:27.782448+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/mail-recipient-budget.test.ts

## Purpose
Integration tests for the per-recipient mail budget, which caps how much mail one mailbox can receive per day. The budget protects the victim of a mail bomb, which a per-caller budget can't do. The tests cover every path that can send mail to a third party. Two are routes whose body names the address (signup, reset). Three are services that pick the recipient themselves (verification resend, pending-email resend, email change). The budget key is the canonical mailbox, so the key cases use `+tag`, casing and Gmail-dot variants of one inbox.

## Key elements
- `refusals()` reads the `rate_limit_refusals_total` metric value for the `mail-recipient` budget label, or 0 if absent.
- `withBudget(limit, body)` runs `body` with the `NODE_MAIL_RECIPIENT_RATE_LIMIT_MAX` environment override set to `limit`.
- `routeBehindLimiter()` imports `mailRecipientLimiter` from `@modules/account/mail-budget` inside `jest.isolateModulesAsync`. This gives it fresh limiter state. It mounts the limiter on an Express app at `POST /mail`, which answers 200 when the request passes.
- `post(app, body)` sends a request with supertest and returns the status code.
- `describe('the route door — signup and reset')` checks these behaviors:
  - Mail is refused with 429 once a mailbox's budget is spent.
  - `+tag` and casing variants count as the same inbox.
  - Gmail dots are collapsed, but dots at other providers are not.
  - A refusal carries a `Retry-After` header, a `RATE_LIMITED` error whose `details` are `{policy: 'mail-recipient', retryAfter}`, and a `RateLimit` header of the form `"mail-recipient";r=0;t=…`. It has no `ratelimit-policy` header.
  - Another mailbox is unaffected.
  - Allowed requests carry no `RateLimit` header.
  - A body with no address, or a non-string address, passes through (200) for validation to handle.
- `describe('the service doors — the recipient is chosen by the server')` checks these behaviors:
  - `accountService.requestEmailVerificationFor` is charged to the account's own mailbox. The refusal is 429 `RATE_LIMITED` with the same `details` shape as the route door.
  - A service-side refusal increments the refusals metric.
  - `resendPendingEmailVerificationFor` is charged to the pending mailbox.
  - `requestEmailChange` to a spent mailbox returns 429 and leaves `pendingEmail` unset.
  - Changing to the current or already-pending address returns 409, not 429.

## Relationships
- `src/modules/account/mail-budget.ts`: the unit under test (`mailRecipientLimiter`).
- `src/modules/account/services/index.ts`: provides `accountService`, whose resend and change methods are exercised directly.
- `src/infrastructure/observability/metrics-rate-limit.ts`: `rateLimitRefusalsTotal` is read to check that refusals are counted.
- `src/modules/users/tests/factories.ts`: `createUser` seeds users. The file also takes `userRepository` from here and uses it to confirm that nothing was saved on a refused change.
- `src/modules/users/repository.ts`: the repository behind `userRepository`.
- `tests/support/*`:
  - `setup-test-db.ts` provides `setupTestDb()`.
  - `environment.ts` provides `withEnvironmentOverrides`.
  - `callers.ts` provides `testCallerContext`.
  - `response.ts` provides `asReject`.

## Notes
- The limiter's store lives in module state, so each route test builds a fresh module through `jest.isolateModulesAsync`. This keeps counts from leaking between tests.
- The service-door tests use distinct accounts that share one canonical mailbox. For example, `resend+a@` and `resend+b@` both count against `resend@example.com`.
- The email-change tests call `createUser` with `verifiedAt: new Date()`.
