---
source: src/infrastructure/config/shared-rules/rate-limits.ts
source_sha256: 45ce429d4234ada9b278e11b38965fb56c89a775b9aa3bf534cbdc7f4b2456d6
context_sha256: 620d721ba20b47c1ff4c844e133d45466c1c3804896f6362b6d00fa3a2e22445
generated_at: 2026-12-14T10:55:37.236156+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/rate-limits.ts

## Purpose
Defines the Zod schema for the *data* of rate-limit budgets, as written in `shared/rules/rate-limits.yaml` (the kernel's budgets) and in each module's `module.yaml` `rateLimits:` block. It covers only the fields a twin backend must copy. Behavior such as how a caller is bucketed (`keyGenerator`), what counts as a success, and what is skipped stays in code. `RateLimitBudget` (`@types`) is this data plus that code.

## Key elements
- `rateLimitBudgetDataSchema` (module-private): a strict object describing one budget:
  - `name`: short row label for a generated table.
  - `namespace`: Redis/memory key prefix, kebab-case (`/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/`).
  - `environmentVariable`: must match `NODE_[A-Z0-9_]+`. It overrides `defaultMax`.
  - `defaultMax`: positive integer used when the env var is unset.
  - `windowMs`: positive integer in milliseconds, or the literal `'shared'` (meaning `NODE_RATE_LIMIT_WINDOW_MS`).
  - `bounds`: one-line description of what the budget limits and why.
  - `audited`: a boolean or `'first'`. `true` stores every refusal; `'first'` stores the first per key per window and logs the rest.
- `camelCaseOf` (module-private): converts a namespace such as `credentials-identity` to `credentialsIdentity`.
- `rateLimitsBlockSchema` (exported): a record of budgets, refined so each record key equals the camelCase of its budget's `namespace`.
- `rateLimitsSchema` (exported): strict object `{ rateLimits: rateLimitsBlockSchema }`, the shape of the kernel's rate-limits YAML file.

## Relationships
- `registry.ts` (same directory), `scenarios/rate-limits.ts`, `scripts/contracts/generate-shared-rule-schemas.ts`, `scripts/docs/module-descriptor.ts` and `tests/unit/infrastructure/config/rate-limits-schema.test.ts` are the graph neighbors of this file. The file itself imports only `zod`, so the direction of each dependency is not visible here.

## Notes
- The schemas are strict, so an unknown key is rejected. The doc comment says an extra key is either a typo or a behavior that belongs in code.
- It uses relative imports only, a constraint referenced from `src/infrastructure/config/shared-rules/load.ts`.
- The refine error message uses the deprecated zod 4 `message` option. An eslint-disable comment records that migrating all refines to `error` is a separate sweep.
