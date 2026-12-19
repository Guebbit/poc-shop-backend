---
source: src/modules/account/mail-budget.ts
source_sha256: 237b1e7c9a5a2252d0573fe80e4a841ff1fc03d3819c7d3e860390cb9f2c86d2
context_sha256: eb993ed74087500f51accb99dc0143860d901a3fca5f12ede71df76dac2cc373
generated_at: 2026-12-19T11:13:29.753377+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/mail-budget.ts

## Purpose
Defines the per-recipient mail budget: a cap on how many mails the app sends to one mailbox in 24 hours, regardless of which flow triggers them. Signup, password reset, email change, both resends and a data export can all be aimed at a stranger's address. A budget on the caller bounds only the caller, not the victim, and `+tag` variants make each attempt look like a new address. The account-deletion mail is not charged, because it goes to the caller's own address behind fresh auth.

## Key elements
- `MAIL_RECIPIENT_BUDGET` (`RateLimitBudget`): spreads `accountRateLimitData.mailRecipient` (imported from a generated rate-limits data module) and adds a `keyedBy` description. The header documents the window as 24 hours with a max of `NODE_MAIL_RECIPIENT_RATE_LIMIT_MAX` (10).
- `chargeMailRecipient(address)` (private): canonicalises the address with `canonicalMailbox`, pseudonymises it with `pseudonymise('rate-limit', …)`, and spends one unit via `chargeBudget`. It returns a `BudgetCharge`.
- `mailRecipientRefusal(address, context)`: the service-side door. It returns `undefined` if the mail fits the budget. Otherwise it records the refusal against the `CallerContext` with `recordBudgetRefusal` and returns a rate-limited `ResponseReject` built by `generateRateLimited`. The reject carries `retryAfterSeconds` and `details.policy` set to the budget namespace. Services use it when they choose the recipient themselves, for example a stored address or a requested new address.
- `mailRecipientLimiter` (Express `RequestHandler`): the route-side door. It reads `email` from the body with `readBodyField`. If none is named, it calls `next()`. Otherwise it charges the budget and either calls `next()` or answers 429 via `refuseRateLimited`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts` provides `chargeBudget`, `recordBudgetRefusal`, `readBodyField`, `refuseRateLimited` and the `BudgetCharge` type.
- `src/infrastructure/persistence/normalize-email.ts` provides `canonicalMailbox`, which strips `+tag` and, for Gmail, dots.
- `src/infrastructure/security/pseudonymise.ts` pseudonymises the canonical mailbox so the raw address is not used as the key.
- `src/infrastructure/http/response.ts` provides `generateRateLimited` and the `ResponseReject` type.
- `src/modules/account/rate-limits.ts` is the neighbor tied to the budget's configuration values, which this file reads from a generated data module.
- `src/types/rate-limit-budget.ts`, `src/types/auth-context.ts` and `src/types/index.ts` back the `RateLimitBudget` and `CallerContext` types imported from `@types`.
- `src/modules/account/routes.ts` presumably mounts `mailRecipientLimiter`, and the `email-change`, `export` and `verification` services in `src/modules/account/services/` presumably call `mailRecipientRefusal`. This is inferred from the doc comments, not shown in this file.
- `src/modules/account/tests/integration/mail-recipient-budget.test.ts` covers the budget.

## Notes
- The key is the canonical mailbox, not the raw address. This is what stops `+tag` and Gmail-dot variants from getting separate budgets.
- The window is 24 hours on purpose, because a per-minute window lets a slow drip through.
- `mailRecipientLimiter` only reads the body's `email` field. A request with no address passes through, and validation is expected to reject it.
- The limiter is meant to be mounted after the route's human-challenge-free limiters and before the controller, so a refused request never reaches the code that sends.
- The limiter charges on every request that names an address, whether or not a mail is later sent.
- See `docs/understand/security.md#the-rate-limit-budgets`.
