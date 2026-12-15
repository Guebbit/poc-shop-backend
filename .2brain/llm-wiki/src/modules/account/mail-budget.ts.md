---
source: src/modules/account/mail-budget.ts
generated_at: 2026-12-15T06:08:53.899655+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/mail-budget.ts

## Purpose
Defines the per-recipient mail budget. It limits how many mails the app sends to one mailbox per day, whichever flow triggers them (signup, password reset, email change, both resends, data export). A budget keyed on the caller only bounds the caller, not the victim, and `+tag` variants make each attempt look like a new address, so this budget is keyed on the recipient's canonical mailbox. The account-deletion mail is not charged. It goes to the caller's own address behind fresh auth.

## Key elements
- `MAIL_RECIPIENT_BUDGET` (`RateLimitBudget`): spreads `accountRateLimitData.mailRecipient` and adds a `keyedBy` description. The module doc gives a 24-hour window and a max of 10 (`NODE_MAIL_RECIPIENT_RATE_LIMIT_MAX`).
- `chargeMailRecipient` (private): canonicalises the address with `canonicalMailbox`, pseudonymises it with `pseudonymise('rate-limit', …)`, and spends one unit via `chargeBudget`. It returns a `BudgetCharge` (`allowed`, `retryAfterSeconds`).
- `mailRecipientRefusal(address, context)`: the service-side door. It resolves to `undefined` if the mail fits. Otherwise it records the refusal against the `CallerContext` with `recordBudgetRefusal` and resolves to a `generateRateLimited` 429 `ResponseReject`. The reject's `details.policy` is the budget namespace.
- `mailRecipientLimiter`: the route-side Express `RequestHandler`. It reads `email` from the body with `readBodyField`. If none is named, it calls `next()`, since nothing will be mailed and validation handles it. Otherwise it charges the budget and either calls `next()` or answers 429 via `refuseRateLimited`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts`: supplies `chargeBudget`, `recordBudgetRefusal`, `readBodyField`, `refuseRateLimited` and the `BudgetCharge` type. This file builds on those primitives.
- `src/infrastructure/persistence/normalize-email.ts`: `canonicalMailbox` produces the key (no `+tag`, no dots for Gmail).
- `src/infrastructure/security/pseudonymise.ts`: `pseudonymise` hashes the mailbox so the raw address is not used as the key.
- `src/infrastructure/http/response.ts`: `generateRateLimited` and the `ResponseReject` type for the service-side refusal.
- `src/modules/account/rate-limits.ts`: the budget values are imported as `accountRateLimitData` from a generated sibling module (`./rate-limits.generated`). The link between that module and `rate-limits.ts` isn't visible here.
- `src/types/rate-limit-budget.ts`, `src/types/auth-context.ts` and `src/types/index.ts`: the `RateLimitBudget` and `CallerContext` types, imported via `@types`.
- `src/modules/account/routes.ts`: the intended place to mount `mailRecipientLimiter` for routes whose body names the address (signup, reset).
- `src/modules/account/services/email-change.ts`, `export.ts` and `verification.ts`: services that choose the recipient themselves, so they are the intended callers of `mailRecipientRefusal`.
- `src/modules/account/tests/integration/mail-recipient-budget.test.ts`: integration test for this budget.

## Notes
- Keys are per recipient, not per caller. Different `+tag` or Gmail-dot variants of one mailbox share one budget.
- The window is 24 hours on purpose. A per-minute window would let a slow drip through.
- `mailRecipientLimiter` should be mounted after the route's other limiters and before the controller, so a refused request never reaches the code that sends.
- A body with no `email` passes the limiter without being charged.
- Each use of the budget spends one unit. A service must call `mailRecipientRefusal` once per mail it intends to send.
- See `docs/understand/security.md#the-rate-limit-budgets` for the wider budget design.
