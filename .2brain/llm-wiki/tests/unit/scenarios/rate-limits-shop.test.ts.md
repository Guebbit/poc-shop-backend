---
source: tests/unit/scenarios/rate-limits-shop.test.ts
source_sha256: c2e18256d9d6a345f5c81b126ad044395c5c375942b969b5eb880d30616dadf4
context_sha256: 14dc22cbcd979adad5aa1666fdf485ea77c404d4319386c1b3461ecfffc67b06
generated_at: 2026-12-14T16:35:57.063653+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/rate-limits-shop.test.ts

## Purpose
A unit test that checks the contact-form rate-limit budgets used by the live entry scenario. These budgets are left at their real limits in `scenarios/rate-limits.ts`. They belong to the `tasks` module, so the file is tagged `// requires-module: tasks` and is skipped on a tier without that module. The live entry's other budgets are covered by `rate-limits.test.ts`.

## Key elements
- `moduleBudgetVariables`: a `ReadonlySet<string>` of every `environmentVariable` from the `rateLimits` of each module in `enabledModules`. Modules with no `rateLimits` are treated as empty.
- The `describe` block "the live entry rate limits of the contact form" runs `it.each` over the entries of `LIVE_SPEC_BUDGETS` whose names start with `NODE_SUBMISSION_`. For each name it asserts two things:
  - The name is in `moduleBudgetVariables`, so the budget exists in an enabled module.
  - The name is among the keys of `SCRIPTED_RATE_LIMITS`, so the scripted run raises it.

## Relationships
- `scenarios/rate-limits.ts` (imported as `@scenarios/rate-limits`): provides `LIVE_SPEC_BUDGETS`, the list of budget names the live entry leaves at their real limits, and `SCRIPTED_RATE_LIMITS`, the budgets the scripted run raises. The test filters the first and checks the keys of the second.
- `src/modules.ts`: provides `enabledModules`. Each module's `rateLimits` entries define which budget environment variables exist.

## Notes
- Only the `NODE_SUBMISSION_` prefix is selected here. This is the contact-form half of the live budgets, which is why the file goes with `tasks`.
- The test fails if a `NODE_SUBMISSION_` name is missing from the enabled modules' budgets or from `SCRIPTED_RATE_LIMITS`.
