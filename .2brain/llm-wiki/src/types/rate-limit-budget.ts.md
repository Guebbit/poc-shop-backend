---
source: src/types/rate-limit-budget.ts
source_sha256: aa14d9e97f533150563aeb513c394a96d894c7d990cc24649a29e53f50dae10d
context_sha256: 881ab9c0d09ba0adeec212c1127d44cae379f5f4c0fa9b81e01f9921dea6f7b9
generated_at: 2026-12-14T15:15:30.254670+00:00
model: claude-code:claude-sonnet-5-5
---

# src/types/rate-limit-budget.ts

## Purpose
Defines the `RateLimitBudget` interface: the pure data description of one rate-limit budget. Modules declare these on their manifest (`AppModule.rateLimits` in `@kernel/registry`), and `buildRateLimiter` (`@infrastructure/http/middlewares/rate-limit`) turns each one into an Express middleware. It lives in `src/types/` instead of beside `AppModule` because infrastructure must build limiters from this shape but may not import kernel. It may only import downward into `types`, which is erased at compile time.

## Key elements
- **`RateLimitBudget`** (the only export), an interface with these fields:
  - Required:
    - `name`: row label for the generated table in `docs/understand/security.md`.
    - `namespace`: Redis/memory key prefix (see `rate-limit-store.ts`).
    - `environmentVariable`: env var that overrides `defaultMax`.
    - `defaultMax`: the budget when that env var is unset.
    - `windowMs`: a number in ms, or `'shared'` to read `NODE_RATE_LIMIT_WINDOW_MS`. A literal number is used for budgets sized to something other than ordinary browsing, such as the two MFA challenge budgets.
    - `keyedBy`: one-line description of the bucketing, for the generated table (e.g. "per account").
    - `bounds`: one line saying what the budget bounds and why. It is not used in a docs table.
    - `audited`: `true` stores an audit event for every refusal. `'first'` stores only the first refusal of a key in a window and logs the rest.
  - Optional:
    - `keyGenerator(request)`: custom bucket key. Omitted means the caller's single address.
    - `skipSuccessfulRequests`: only failed requests spend the budget (see `credentialLimiters`).
    - `skip(request)`: requests the budget never applies to. Only the global brake uses it, to exempt `GET /livez` and `GET /readyz`.
    - `requestWasSuccessful(request, response)`: custom success check instead of the response status. The payments decline budget uses it so that only a genuine decline counts, not the confirm route's other 409.
    - `requestPropertyName`: where `express-rate-limit` stores the counter on `request`, for downstream gates (`loginChallengeGate`, `paymentDeclineChallengeGate`).
    - `escalation: { doublings }`: each repeat lockout of the same key doubles in length, up to `doublings` times. The first lasts `windowMs`, the next `2 × windowMs`, and so on. Absent means a flat window. Only the per-account credential budget uses it (see `escalatingStore`).

## Relationships
- **`src/kernel/registry.ts`**: its `AppModule` manifest holds `RateLimitBudget` values.
- **`src/infrastructure/http/middlewares/rate-limit.ts`**: `buildRateLimiter` is the factory that consumes this shape. The infrastructure-owned budgets are built from it too.
- **Module `rate-limits.ts` files** (`src/modules/account/`, `cart/`, `invoicing/`, `notes/`, `orders/`, `payments/`, `returns/`, `tasks/`): these modules declare their budgets as `RateLimitBudget` data. `src/modules/account/mail-budget.ts` and `src/infrastructure/http/config.ts` are also graph neighbors.
- **`scripts/docs/generate-rate-limit-budgets.ts`**: uses the descriptive fields (`name`, `keyedBy`) to generate the docs table.
- **`src/types/index.ts`**: sits alongside this file in the types layer.
- **`tests/cross-cutting/rate-limit-budgets.test.ts`**: cross-cutting test over the budgets.

## Notes
- This file holds data only. The behavior lives in `buildRateLimiter`.
- The `Request` and `Response` types come from `express`, imported as types only.
- `skip` differs from `skipSuccessfulRequests`. `skip` exempts a request entirely. `skipSuccessfulRequests` still counts it but not against the budget.
