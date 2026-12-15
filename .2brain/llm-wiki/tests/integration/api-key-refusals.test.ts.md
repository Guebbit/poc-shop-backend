---
source: tests/integration/api-key-refusals.test.ts
source_sha256: 27a25a5f40467175b73b4237b761dd015bf53b120150c177f4cd3bfc920f10f9
context_sha256: 7389f45d67c05f3509c27a1890c271ab59af39f6af146df40f108da78762c983
generated_at: 2026-12-14T15:33:23.951267+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/api-key-refusals.test.ts

## Purpose
Integration test that pins down what an API key leaves behind when it exceeds its own rate limit: every refusal yields a 429, a log line and a metric count, but only the first refusal per key per window is persisted as an audit row. This keeps a key that hammers the API from turning each request into a database write.

## Key elements
- `setupTestDb()` – prepares the test database; `apiKeysModule.onRegistered?.()` installs the credential resolver as a real boot would.
- `withTwoPerWindow()` – loads a fresh registry copy of the rate-limit middleware, audit module, rate-limit metrics and logger, with `NODE_API_KEY_RATE_LIMIT_MAX=2`. It registers `auditLogService.record` as the audit sink and returns `apiKeyLimiter`, `refusalsTotal` and `auditLogger`.
- `resolveKey(apiKeyLimiter)` – stand-in for `getAuth`'s credential branch. It runs the real `resolveCredential` on the bearer token, sets `request.credentialId`, then calls the limiter.
- `rowsOf(credentialId)` – counts stored `security.rate_limit_hit` audit rows for a credential.
- `idOf(secret)` – resolves a secret to its credential id and throws if it does not resolve.
- The single test, "stores one audit row per key and window, and logs and counts every refusal":
  - Mints two keys and sends six requests with the first, expecting statuses `[200, 200, 429, 429, 429, 429]`.
  - Expects the `api-key` budget refusal metric to rise by 4 and four `security.rate_limit_hit` log calls.
  - Sends four requests with the second key, then expects exactly one audit row for each key.

## Relationships
- `@infrastructure/http/middlewares/rate-limit`, `observability/audit`, `observability/metrics-rate-limit` and `adapters/logger` are imported dynamically inside `withReloadedRateLimits`, so the counter, audit lines and sink all belong to one freshly loaded copy.
- `@kernel/authentication` supplies `resolveCredential`.
- `@modules/api-keys/module` provides `onRegistered`, which installs the resolver.
- `@modules/audit-logs/service` (`record`) is the audit sink, and `@modules/audit-logs/model` is queried to count the stored rows.
- `@modules/users/tests/factories` (`userRepository`) is used to rename the minter's user so a second credential can be created.
- `@tests/credentials` (`credentialHolding`) mints keys.
- `@tests/rate-limit-harness` provides `appAnswering`, `statusOf` and `withReloadedRateLimits`.
- `@tests/eventually` polls until rows land.
- `@tests/setup-test-db` provides the test database.

## Notes
- This file imports the audit, metrics and logger modules only through the reloaded registry. Its own direct imports of them would see nothing.
- The limiter sits behind a stand-in resolver rather than the real app. That the real `getAuth` hands resolved keys to this limiter is covered in `tests/cross-cutting/api-key-authentication.test.ts`.
- `credentialHolding` uses a fixed email and username, so the test renames the first user via `userRepository.updateMany` before minting the second key.
- Absence of rows cannot be polled for. The test waits for each key's first row (via `eventually`) before counting, so the final `[1, 1]` assertion is made after both rows have landed.
- Background: `docs/understand/security.md#the-rate-limit-budgets`.
