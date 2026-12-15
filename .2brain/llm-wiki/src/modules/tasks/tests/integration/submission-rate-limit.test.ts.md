---
source: src/modules/tasks/tests/integration/submission-rate-limit.test.ts
source_sha256: 52f7cb13dfcd7fd2ff5b192948fad61f6368ab6356366fdee009bb4b7b078398
context_sha256: 6fd063d14c96f0ddb2f329016f600d5a2ca4f74eb0b7737c137c22196e292506
generated_at: 2026-12-14T14:30:06.474945+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/submission-rate-limit.test.ts

## Purpose
Integration tests for `submissionLimiter`, the rate-limit budget on `POST /tasks`. They send real requests through `express-rate-limit`'s middleware and verify that the budget is spent on every request, including successful ones. This is the opposite of `credentialLimiters`, which use `skipSuccessfulRequests`. The guarded regression is mounting `credentialLimiters` on `POST /tasks`: abusive contact-form submissions return `201`, so none of them would be counted.

## Key elements
- `submissionLimiterWithBudget(limit)`: helper that calls `withReloadedRateLimits` to re-import `@modules/tasks/rate-limits` with `NODE_SUBMISSION_RATE_LIMIT_MAX` set to `limit`, and returns `module.submissionLimiter`.
- Test "spends the budget on a SUCCESSFUL request": budget of 3, handler returns `201`. Five requests give `201, 201, 201, 429, 429`.
- Test "also spends the budget on a FAILED request": same setup, handler returns `422`. Five requests give `422, 422, 422, 429, 429`.
- Test "logs every refusal": budget of 1. It reloads both the limits module and `@infrastructure/adapters/logger`, and spies on `logger.warn`. The first request must not log. The second (429) must call `warn` with a message containing `POST /tasks` and metadata `{ method: 'POST', route: '/tasks', statusCode: 429 }`. The spy is restored at the end.

## Relationships
- `src/modules/tasks/rate-limits.ts`: provides `submissionLimiter`, loaded fresh in each test with an env override. A comment notes that its pure-configuration properties (the default value and its relation to the global budget) are covered by a separate unit suite rather than here.
- `tests/support/rate-limit-harness.ts`: provides `withReloadedRateLimits`, imported as `@tests/rate-limit-harness`. It reloads the modules under a controlled environment and extracts the pieces the test needs.

## Notes
- The file builds its own Express apps with a real `/tasks` path instead of using the harness's `appAnswering`. That helper's fixed `/route` can't satisfy the log-line assertion that names `POST /tasks`.
- The log test exists because `installSecurity` mounts the limiters before `installRequestContext` mounts the request logger. A 429 therefore never reaches the request logger, and the global brake emits no audit event. The limiter's own `warn` line is the only record of a refusal.
- The logger is imported through the same reload callback so the spy attaches to the copy of the module the limiter writes to.
