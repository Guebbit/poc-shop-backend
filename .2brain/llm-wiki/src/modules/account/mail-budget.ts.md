---
source: src/modules/account/mail-budget.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:08:53.899655+00:00
=======
generated_at: 2026-12-19T06:17:52.761541+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/mail-budget.ts

## Purpose
<<<<<<< HEAD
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
=======
Implements the per-recipient mail budget. It caps how many mails the app sends to one mailbox per day, whichever flow triggers them: signup, password reset, email change, both resends and a data export. A budget on the caller only bounds the caller and never the victim, and a `+tag` makes every attempt look like a new address. The budget is therefore keyed on the mailbox itself. The account-deletion mail is not charged, because it goes to the caller's own address behind fresh auth.

## Key elements
- `MAIL_RECIPIENT_BUDGET` (`RateLimitBudget`): spreads `accountRateLimitData.mailRecipient` from `./rate-limits.generated` and adds a `keyedBy` description. The doc comment says the limit is 10 mails per 24-hour window (`NODE_MAIL_RECIPIENT_RATE_LIMIT_MAX`).
- `chargeMailRecipient` (private): canonicalises the address with `canonicalMailbox`, pseudonymises it under the `'rate-limit'` namespace, and spends one unit via `chargeBudget`. It returns a `BudgetCharge` (`allowed`, `retryAfterSeconds`).
- `mailRecipientRefusal(address, context)`: the service-side door, for services that pick the recipient themselves.
  - It resolves to `undefined` when the mail may be sent.
  - Otherwise it records the refusal against the `CallerContext` with `recordBudgetRefusal` and returns a rate-limited `ResponseReject` built by `generateRateLimited`. The reject carries `details.policy` set to the budget namespace.
- `mailRecipientLimiter`: the route-side Express `RequestHandler`.
  - It reads `email` from the request body with `readBodyField`.
  - If no address is named, it calls `next()` so validation can answer.
  - If the budget has room, it calls `next()`.
  - Otherwise it answers 429 via `refuseRateLimited`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts`: supplies the budget machinery used here (`chargeBudget`, `recordBudgetRefusal`, `readBodyField`, `refuseRateLimited`, `BudgetCharge`).
- `src/infrastructure/http/response.ts`: `generateRateLimited` and the `ResponseReject` type for the service-side refusal.
- `src/infrastructure/persistence/normalize-email.ts`: `canonicalMailbox` produces the key (no `+tag`, no dots for Gmail).
- `src/infrastructure/security/pseudonymise.ts`: `pseudonymise` hashes the canonical mailbox so the raw address is not used as the key.
- `src/modules/account/rate-limits.ts`: sits beside this file in the module. The budget data itself is imported from `./rate-limits.generated`.
- `src/types/rate-limit-budget.ts`, `src/types/auth-context.ts` and `src/types/index.ts`: the `@types` imports (`CallerContext`, `RateLimitBudget`) come from this area. The neighbors `auth-context.ts` and `rate-limit-budget.ts` presumably define them.
- `src/modules/account/routes.ts`: the route-side limiter is meant to be mounted on routes whose body names the address (signup, reset).
- `src/modules/account/services/email-change.ts`, `src/modules/account/services/export.ts` and `src/modules/account/services/verification.ts`: the services that choose the recipient themselves and would use `mailRecipientRefusal`.
- `src/modules/account/tests/integration/mail-recipient-budget.test.ts`: the integration test for this budget.
>>>>>>> core

The file itself doesn't show which routes or services import it. Those links are inferred from the doc comments and the neighbor list.

## Notes
<<<<<<< HEAD
- Keys are per recipient, not per caller. Different `+tag` or Gmail-dot variants of one mailbox share one budget.
- The window is 24 hours on purpose. A per-minute window would let a slow drip through.
- `mailRecipientLimiter` should be mounted after the route's other limiters and before the controller, so a refused request never reaches the code that sends.
- A body with no `email` passes the limiter without being charged.
- Each use of the budget spends one unit. A service must call `mailRecipientRefusal` once per mail it intends to send.
- See `docs/understand/security.md#the-rate-limit-budgets` for the wider budget design.
=======
- The window is deliberately 24 hours, because a per-minute window lets a slow drip through.
- `mailRecipientLimiter` should be mounted after the route's human-challenge-free limiters and before the controller, so a refused request never reaches the code that sends.
- Each call to either door spends one unit, so a service should call `mailRecipientRefusal` only when it is about to send.
- Policy documentation is at `docs/understand/security.md#the-rate-limit-budgets`.
>>>>>>> core
