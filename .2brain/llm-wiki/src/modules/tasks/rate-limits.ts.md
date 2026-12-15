---
source: src/modules/tasks/rate-limits.ts
source_sha256: 793c922b470f029e6509f68b0ec857769f4d88d8b436b6060ed7feeb515e54a0
context_sha256: ed9c4cb7e4a62b184a661bafcf7fb69590ac0608805145def9fd04833c9e4963
generated_at: 2026-12-14T14:24:37.583429+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/rate-limits.ts

## Purpose
Defines the Tasks module's rate-limit budgets for the contact form (`POST /tasks`). Each budget is plain data (`RateLimitBudget`) built from generated values in `./rate-limits.generated` and turned into Express middleware by the shared `buildRateLimiter` factory, the same one other modules use.

## Key elements
- `SUBMISSION_ADDRESS_BUDGET` (private): spreads `tasksRateLimitData.submissions` and keys it by caller address (`KEYED_BY_ADDRESS`).
- `submissionLimiter` (exported `RequestHandler`): the address-keyed limiter for `POST /tasks` on its own.
- `SUBMISSION_IDENTITY_BUDGET` (private): spreads `tasksRateLimitData.submissionIdentity`, keyed by submitted email (`KEYED_BY_SUBMITTED_EMAIL`) with `keyGenerator: identityOf`.
- `SUBMISSION_BLOCK_BUDGET` (private): spreads `tasksRateLimitData.submissionBlock`, keyed by caller address block (`KEYED_BY_ADDRESS_BLOCK`) with `keyGenerator: addressBlockOf`.
- `contactLimiters` (exported `RequestHandler[]`): `[submissionLimiter, identity limiter, address-block limiter]`, in that order.
- `tasksRateLimits` (exported `readonly RateLimitBudget[]`): the three budget objects, for declaration on the module.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts` (imported as `@infrastructure/http/middlewares/rate-limit`): supplies `buildRateLimiter`, `identityOf`, `addressBlockOf` and the `KEYED_BY_*` constants.
- `src/types/rate-limit-budget.ts` (re-exported through `src/types/index.ts` as `@types`): supplies the `RateLimitBudget` type.
- `src/modules/tasks/module.ts`: lists `tasksRateLimits` on its `rateLimits` field.
- `src/modules/tasks/routes.ts`: the contact-form route is the consumer of `submissionLimiter` and `contactLimiters`. The file itself does not name the consumer, so check the routes file for which one it applies.
- Tests: `src/modules/tasks/tests/unit/rate-limits.test.ts`, `src/modules/tasks/tests/integration/submission-rate-limit.test.ts` and `src/modules/tasks/tests/integration/contact-identity-rate-limit.test.ts` cover these budgets.

## Notes
- Unlike the credential budgets, successful requests count against these budgets. Every abusive contact-form post returns `202`, so skipping successful requests would not bound the abuse.
- `contactLimiters` already includes `submissionLimiter`. Applying both to the same route would count the address budget twice.
- The email-keyed budget relies on `identityOf` reading the sender's email, the same way the credential and signup budgets do. The form has no other identity beyond free text.
- Limits and windows are not set here. They come from the generated `./rate-limits.generated` data file.
- Rationale is documented in `docs/understand/security.md#the-rate-limit-budgets`.
