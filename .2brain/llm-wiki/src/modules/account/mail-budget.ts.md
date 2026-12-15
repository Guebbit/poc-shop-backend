---
source: src/modules/account/mail-budget.ts
generated_at: 2026-12-14T11:31:12.720792+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/mail-budget.ts

## Purpose
Defines the per-recipient mail budget. It caps how many mails the app will send to one mailbox per day, whichever flow triggers them: signup, password reset, email change, both resends and a data export. A budget keyed on the caller bounds the caller and not the victim, and a `+tag` makes each attempt look like a new address. This budget is keyed on the recipient's canonical mailbox. The account-deletion mail is not charged, because it goes to the caller's own address behind fresh auth.

## Key elements
- `MAIL_RECIPIENT_BUDGET` (`RateLimitBudget`): the budget definition. It spreads `accountRateLimitData.mailRecipient` from the generated `./rate-limits.generated` module and adds a `keyedBy` description. The header comment gives a 24-hour window and a max of 10, set by `NODE_MAIL_RECIPIENT_RATE_LIMIT_MAX`. The actual values come from the generated data, which isn't visible here.
- `chargeMailRecipient` (private): canonicalises the address with `canonicalMailbox`, pseudonymises it with `pseudonymise('rate-limit', …)`, and spends one unit via `chargeBudget`. It returns a `BudgetCharge` (`allowed`, `retryAfterSeconds`).
- `mailRecipientRefusal(address, context)`: the service-side door. It charges the address and resolves to `undefined` if the mail fits. Otherwise it calls `recordBudgetRefusal` against the `CallerContext` and resolves to a `generateRateLimited(...)` rejection. The rejection's `details.policy` is the budget namespace. Services use it when they picked the recipient themselves.
- `mailRecipientLimiter` (Express `RequestHandler`): the route-side door. It reads `email` from the request body with `readBodyField`. If there is none, it calls `next()` and leaves validation to answer. Otherwise it charges the address and either calls `next()` or answers 429 via `refuseRateLimited(MAIL_RECIPIENT_BUDGET, retryAfterSeconds)`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts`: supplies `chargeBudget`, `recordBudgetRefusal`, `readBodyField`, `refuseRateLimited` and the `BudgetCharge` type. This file only wires the recipient budget into those primitives.
- `src/infrastructure/persistence/normalize-email.ts`: `canonicalMailbox` produces the key. It drops the `+tag`, and drops dots for Gmail.
- `src/infrastructure/security/pseudonymise.ts`: `pseudonymise` keeps the raw address out of the stored rate-limit key.
- `src/infrastructure/http/response.ts`: `generateRateLimited` and the `ResponseReject` type build the service-side 429.
- `src/modules/account/rate-limits.ts`: this file imports its budget parameters from `./rate-limits.generated`. The neighbor list doesn't show how that generated module relates to `rate-limits.ts`.
- `src/types/rate-limit-budget.ts`, `src/types/auth-context.ts` and `src/types/index.ts`: supply the `RateLimitBudget` and `CallerContext` types, imported from `@types`.
- `src/modules/account/routes.ts`: presumably mounts `mailRecipientLimiter` on routes whose body names an address (signup, reset). The header describes this use.
- `src/modules/account/services/email-change.ts`, `src/modules/account/services/export.ts` and `src/modules/account/services/verification.ts`: the service-side callers of `mailRecipientRefusal`, which the header describes (resends, requested new address, export).
- `src/modules/account/tests/integration/mail-recipient-budget.test.ts`: the integration test for this budget.

## Notes
- The window is 24 hours on purpose. The header says a per-minute window lets a slow drip through.
- The route-side limiter should sit after the route's other limiters and before the controller, so a refused request never reaches the code that sends.
- A body with no `email` passes the limiter without being charged.
- The limiter only reads the body field `email`. Flows where the service picks the recipient must call `mailRecipientRefusal` themselves.
