---
source: src/modules/tasks/tests/integration/contact-identity-rate-limit.test.ts
source_sha256: e34fdfb8de9a40e4f18e1057b04086bfaf7ce398fcf02229356eb129c2e72c49
context_sha256: add90bc70b1bfa2b5adf6c62374f21af126004841796a871f35ce03a87aae523
generated_at: 2026-12-14T14:27:47.699371+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/contact-identity-rate-limit.test.ts

## Purpose
Integration tests for `contactLimiters` in `src/modules/tasks/rate-limits.ts`. They check that the contact limiters enforce a per-identity (submitted email) budget in addition to the per-address budget from `submissionLimiter`. The address-only case is covered in `submission-rate-limit.test.ts`. The file also checks that the limiters are mounted on the real `POST /tasks` route.

## Key elements
- `withTasksRateLimits(overrides, pick)`: a helper that binds `withReloadedRateLimits` to `@modules/tasks/rate-limits`. It re-imports the module with env overrides applied and returns whatever `pick` selects.
- `describe('contactLimiters')`: the unit-level test. It sets `NODE_SUBMISSION_RATE_LIMIT_MAX=50`, `..._EMAIL_MAX=2` and `..._BLOCK_MAX=50`, and builds a trivial app with `appAnswering(201, false, ...contactLimiters)`. It then posts to `/route`:
  - The same email gets 201, 201, then 429.
  - A different email from the same address still gets 201.
- `describe('mounted on the real routes')`: calls `setupTestDb()`, then posts a valid contact body to the real `POST /tasks` through `api()`. It asserts that the response has a `ratelimit` header (draft-7), which shows the limiter array is wired to the route.

## Relationships
- `src/modules/tasks/rate-limits.ts`: the module under test. `contactLimiters` is loaded dynamically with the env overrides.
- `tests/support/rate-limit-harness.ts` (`@tests/rate-limit-harness`): provides `withReloadedRateLimits`, `appAnswering` and `statusOf`.
- `tests/support/http.ts` (`@tests/http`): provides `api()`, used for the real-route request.
- `tests/support/setup-test-db.ts` (`@tests/setup-test-db`): `setupTestDb()` prepares the DB for the mounted-route suite.
- `tests/support/api.ts`: a graph neighbor, but it is not imported directly here.
- `supertest` drives the trivial app.

## Notes
- The first test uses a trivial handler on purpose. The behavior under test belongs to the limiter, not the contact controller.
- The address and block maxes are set high (50) so that only the email budget (2) can trip.
- The `ratelimit` header is used as the fingerprint of the limiter, the same approach as the login case in `auth-hardening.test.ts`.
- The comparable account-side identity limiters (`signupLimiters`, `resetRequestLimiters`) are tested in `src/modules/account/tests/integration/identity-rate-limit.test.ts`.
