---
source: tests/unit/scenarios/rate-limits.test.ts
source_sha256: 1d65f856ce5020fcf4cdbfc52c951a1e9986a4382acd0c836d5e2a61491ad319
context_sha256: c3f9e2ca6fa6479d886931811cb865622f5a97f44ee034aaac1b93fac63150a6
generated_at: 2026-12-14T16:36:03.889591+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/rate-limits.test.ts

## Purpose
Unit test that guards the live entry's rate-limit exclusions defined in `scenarios/rate-limits.ts`. It ensures that a renamed or removed budget fails here, instead of silently ending up raised (or not raised) in a live run. Contact-form budgets belong to `tasks` and are checked in `tests/unit/scenarios/rate-limits-shop.test.ts`.

## Key elements
- `realBudgetVariables`: a set of every real budget environment variable. It is built from each enabled module's `rateLimits` (`environmentVariable`) plus `INFRASTRUCTURE_RATE_LIMITS`.
- Test: each `LIVE_SPEC_BUDGETS` name (excluding those starting with `NODE_SUBMISSION_`) must exist in `realBudgetVariables` and be a key of `SCRIPTED_RATE_LIMITS`.
- Test: the keys of `SCRIPTED_RATE_LIMITS`, minus `NODE_RATE_LIMIT_REDIS_URL`, must equal all real budget variables minus `NODE_MFA_CHALLENGE_MAX` (the challenge guess limit), compared sorted.
- Test: the keys of `LIVE_RATE_LIMITS` must equal the scripted keys, minus `NODE_RATE_LIMIT_REDIS_URL` and minus anything in `LIVE_SPEC_BUDGETS`.
- Test: `LIVE_RATE_LIMITS` must not contain `NODE_RATE_LIMIT_REDIS_URL`, so the counters stay in Redis, where a restore clears them.

## Relationships
- `scenarios/rate-limits.ts` (imported via `@scenarios/rate-limits`): supplies `LIVE_RATE_LIMITS`, `LIVE_SPEC_BUDGETS` and `SCRIPTED_RATE_LIMITS`, which are the subjects under test.
- `src/infrastructure/http/middlewares/rate-limit.ts`: supplies `INFRASTRUCTURE_RATE_LIMITS`, the infrastructure-owned budgets that count as real.
- `src/modules.ts`: supplies `enabledModules`, whose optional `rateLimits` entries provide the module-owned budgets.

## Notes
- The set of real budgets is derived from the live module and infrastructure declarations, so adding a new budget makes the "raises every declared budget" test fail until `SCRIPTED_RATE_LIMITS` is updated. The one exception is `NODE_MFA_CHALLENGE_MAX`, which is deliberately left unraised.
- `NODE_RATE_LIMIT_REDIS_URL` is a scripted key but is not a budget. It is excluded from the budget comparisons and must never be in the live set.
- `NODE_SUBMISSION_*` names are exempt from the existence check in the first test.
