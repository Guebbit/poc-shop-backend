---
source: src/modules/api-keys/tests/integration/global-limit-refund.test.ts
source_sha256: 06574dccece6ecd587fb736f4438a6c648a34a876ae9a06c685bb77129b113aa
context_sha256: 2c8e041b7972bacb7cb3e2495d008e03090de2bfbaa0977d4735b578f9633a56
generated_at: 2026-12-14T12:11:18.058100+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/tests/integration/global-limit-refund.test.ts

## Purpose
Integration test verifying that the global rate limiter ("browsing brake") refunds requests that carry a resolved api-key. Partners sharing one exit address are then bound by their own per-key budget instead of one shared global budget. The tests use a trivial handler, because the property belongs to the limiter and not to `getAuth`.

## Key elements
- `withSmallBudgets()` reloads the rate-limit module with `NODE_RATE_LIMIT_MAX=2` and `NODE_API_KEY_RATE_LIMIT_MAX=3`. It returns `{ rateLimiter, apiKeyLimiter }`.
- `resolveKey(apiKeyLimiter)` is a stand-in middleware for `getAuth`'s credential branch. It treats an `x-test-key` header starting with `sk_valid_` as resolved, sets `request.credentialId`, and runs the key limiter. Any other header, or none, passes straight through.
- Test cases in `describe('the global brake and a resolved api-key')`:
  - **Valid key past the global limit:** three requests pass (the key's budget of 3), and the fourth gets a 429 from the key limiter.
  - **Fake `sk_` key:** a fake key is capped like a request with no header. Two requests pass, and the third gets a 429. A later request with no header from the same address also gets a 429, because the fakes spent the shared anonymous budget.
  - **Two keys behind one address:** each key gets its own budget of 3. Both are refused on the fourth request.
  - **Banned minter's real key:** the test mounts the real `getAuth` and sets all users `active: false`. The 401 refusals are not refunded, so the third request hits the address brake with a 429. As a control, after the users are reactivated, the same key from another address gets three 200s.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts` is the system under test. It is loaded dynamically, and its `rateLimiter` and `apiKeyLimiter` exports are used.
- `src/kernel/middlewares/authorizations.ts` supplies the real `getAuth`, used only in the banned-minter case.
- `src/modules/api-keys/module.ts` has its `onRegistered?.()` called at load time to install the credential resolver, which the real `getAuth` needs.
- `src/modules/users/tests/factories.ts` supplies the `userRepository` that the banned-minter case uses to ban and unban users. That repository comes from `src/modules/users/repository.ts`.
- `tests/support/rate-limit-harness.ts` provides `appAnswering`, `statusOf` and `withReloadedRateLimits`.
- `tests/support/credentials.ts` provides `credentialHolding(['read:User'])`, which mints a real secret.
- `tests/support/setup-test-db.ts` provides `setupTestDb()`, which sets up the test database.

## Notes
- Each test reloads the limiters with fresh small budgets, so counters don't carry over between tests.
- The tests use `X-Forwarded-For` to simulate distinct client addresses.
- The banned-key case relies on a suspended key setting nothing on the request, so there is no `credentialId` to trigger a refund.
