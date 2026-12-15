---
source: tests/cross-cutting/authorization-conformance.test.ts
source_sha256: 39bf3c8cdcb72ed9786589e2f4904f81085c87a4df4d4964a7e883c163299944
context_sha256: 9f745aec1f2c92b7548cef3ac5fcf708ad7965a08e573324f68f764675949d2b
generated_at: 2026-12-14T15:22:48.080223+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/authorization-conformance.test.ts

## Purpose
Runs the shared `shared/cases/authorization.cases.yaml` file against this repository's CASL-based evaluator. The same file is committed byte-for-byte in the PHP twin, where Laravel's Gate and Policies answer the same cases. The two backends are twins only as far as this file says. It therefore includes DENY cases, since a widened scope would not fail a test that only checks allowed actions. It also enforces minimum case counts so a silently empty file cannot pass.

## Key elements
- `CaseCaller` (interface): a caller as written in the YAML. It has `id`, `scope`, `tenantId`, and optionally raw `permissions`, a `role` name, or an `audience`.
- `ConformanceCase` (interface): one YAML row with `name`, `caller`, `action`, `subject`, `resource` (the row fields a rule may inspect), and `expect` (`'allow' | 'deny'`).
- `cases`: the parsed contents of the YAML file, read with `readFileSync` and `yaml.parse` at module load.
- `callerOf(declared)`: builds a `Caller` through `assembleCaller`. It takes the union, deduplicated with a `Set`, of the role's permissions (`permissionsOfRole`), the audience's permissions (`AUDIENCE_ROLES[audience].permissions`), and any raw `permissions`. A change to the roles file therefore reaches every case that names that role.
- `shopDeployed` / `MIN_CASES` / `MIN_DENY` / `MIN_ALLOW`: the floors on total, deny, and allow cases. They are 30/20/10 when the `orders` module is deployed and 20/12/6 otherwise.
- Test 1, "reads enough cases to be worth running": asserts the three floors.
- Test 2, `it.each` over the cases: builds the ability with `buildAbility(callerOf(...))`. It calls `.can(action, subject(type, {...resource}))` and compares `'allow'` or `'deny'` with `expect`.

## Relationships
- `@kernel/ability`: supplies `buildAbility`, the evaluator under test.
- `@kernel/permissions`: supplies `AUDIENCE_ROLES`, `assembleCaller`, `permissionsOfRole`, and the `AudienceName` type, which expand roles and audiences into permissions.
- `@types` (`src/types/index.ts`, with `src/types/auth-context.ts` as its neighbor): supplies the `Caller` type, whose `scope` field is reused in `CaseCaller`.
- `@tests/paths` (`tests/support/paths.ts`): supplies `isDeployed('orders')`, which selects the floors.
- `@casl/ability`: `subject()` tags the plain resource objects with their type.

## Notes
- The floors use the same guard as `check-references.ts`. The allow floor is separate because an evaluator that refuses everything would pass every deny case.
- Resources are plain attribute objects from YAML, not class instances. They describe rows, which is also the shape a query filter takes.
- The file is not copied between backends. Each side keeps an identical committed copy, as with the Spectral rulesets.
- Shop cases are more than half of the file, so the lower floors apply on checkouts without the shop (the core tiers).
