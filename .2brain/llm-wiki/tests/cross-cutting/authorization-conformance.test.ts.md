---
source: tests/cross-cutting/authorization-conformance.test.ts
<<<<<<< HEAD
source_sha256: 39bf3c8cdcb72ed9786589e2f4904f81085c87a4df4d4964a7e883c163299944
context_sha256: 9f745aec1f2c92b7548cef3ac5fcf708ad7965a08e573324f68f764675949d2b
generated_at: 2026-12-14T15:22:48.080223+00:00
=======
source_sha256: 6180269ec610353fb1f9999f607596ff2044d3511dccce11829d480ddf5b0868
context_sha256: 59a87fa80d03e928d2778ea7014dee1f06f499bbdbdb432e0388e039af7cab48
generated_at: 2026-12-19T06:28:44.710735+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/authorization-conformance.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Runs the shared authorization cases file (`shared/cases/authorization.cases.yaml`) against this repository's own evaluator (CASL). The same YAML is committed byte-identically in the PHP twin backend, which runs it against Laravel's Gate and Policies. The two backends match only as far as this file says they do, so it deliberately includes DENY cases, because a widened scope would not fail a test that only checks allowed paths.

## Key elements
- `CaseCaller` / `ConformanceCase` — types for a YAML row: caller (id, scope, tenantId, plus optional `role`, `audience` or raw `permissions`), `action`, `subject`, `resource` attributes, and `expect` (`'allow' | 'deny'`).
- `cases` — parsed from `shared/cases/authorization.cases.yaml` with `yaml`.
- `callerOf` — builds a `Caller` through `assembleCaller`. It takes the union (deduplicated with a `Set`) of the role's expansion (`permissionsOfRole`), the audience's permissions (`AUDIENCE_ROLES[audience].permissions`) and any raw permissions. Role changes in the roles file therefore reach every case that names that role.
- `MIN_CASES` (20), `MIN_DENY` (12), `MIN_ALLOW` (6) — floors on the case counts.
- Floor test (`reads enough cases to be worth running`) — asserts the total, deny and allow counts meet those floors.
- Per-case `it.each` — for each case, calls `buildAbility(callerOf(caller)).can(action, subject(type, {...resource}))` and compares `allow`/`deny` to `expect`.

## Relationships
- `src/kernel/ability.ts` — `buildAbility` creates the CASL ability under test.
- `src/kernel/permissions.ts` — supplies `AUDIENCE_ROLES`, `assembleCaller`, `permissionsOfRole` and the `AudienceName` type for expanding roles and audiences.
- `src/types/index.ts` (imported as `@types`) — provides the `Caller` type; `src/types/auth-context.ts` is its related neighbor in the type graph.
- `@casl/ability` (external) — `subject()` tags the plain resource objects.

## Notes
- The floors guard against a silently empty suite reporting a clean model, the same guard `check-references.ts` uses. Allow and deny are floored separately because an evaluator that refuses everything would pass every deny case.
- Resources are plain objects wrapped with `subject()`, not class instances. This matches how a rule is actually evaluated and the shape a query filter takes, since the cases describe rows.
- The YAML file is read from disk and never copied between the backends. Edit it identically in both. No sync mechanism exists, so the byte-identical copies rely on discipline, as with the Spectral rulesets.
>>>>>>> core
