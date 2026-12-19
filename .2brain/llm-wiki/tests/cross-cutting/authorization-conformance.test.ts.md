---
source: tests/cross-cutting/authorization-conformance.test.ts
source_sha256: 39bf3c8cdcb72ed9786589e2f4904f81085c87a4df4d4964a7e883c163299944
context_sha256: 9f745aec1f2c92b7548cef3ac5fcf708ad7965a08e573324f68f764675949d2b
generated_at: 2026-12-19T12:32:15.081189+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/authorization-conformance.test.ts

## Purpose
Runs the shared `shared/cases/authorization.cases.yaml` file against this repository's own authorization evaluator (CASL). The same file is committed byte-identical in the PHP twin backend, which runs it against Laravel's Gate and Policies. Nothing copies it between the two. The twins agree only as far as this file says they do. It holds DENY cases on purpose, because a widened scope would not fail a test that only checks the right thing is allowed.

## Key elements
- `CaseCaller` – a caller as the YAML writes it. It has `id`, `scope`, `tenantId`, and optionally a `role`, an `audience`, or raw `permissions`.
- `ConformanceCase` – one YAML row: `name`, `caller`, `action`, `subject`, `resource` (a plain attributes object), and `expect` (`'allow'` or `'deny'`).
- `cases` – the parsed YAML, read with `readFileSync` and `yaml.parse` from `shared/cases/authorization.cases.yaml`. The path is resolved from the test file's directory (`__dirname`) up two levels.
- `callerOf(declared)` – builds a `Caller` with `assembleCaller`. It merges, as a de-duplicated set, `permissionsOfRole(role)`, `AUDIENCE_ROLES[audience].permissions`, and any raw `permissions`. A change to the roles file therefore reaches every case that names that role.
- `shopDeployed`, `MIN_CASES`, `MIN_DENY`, `MIN_ALLOW` – floors on file size and on the deny and allow counts. They are 30/20/10 when the `orders` module is deployed and 20/12/6 otherwise.
- The `describe` block has two parts:
  - A floor test that fails if the file is emptied or shrinks below the minimums.
  - An `it.each` over every case that calls `buildAbility(callerOf(caller)).can(action, subject(subjectName, {...resource}))`. It compares `'allow'` or `'deny'` to `expect`.

## Relationships
- `@kernel/ability`: `buildAbility` produces the CASL ability under test.
- `@kernel/permissions`: supplies `assembleCaller`, `permissionsOfRole`, `AUDIENCE_ROLES`, and the `AudienceName` type, which expand roles and audiences into permissions.
- `@types` (`src/types/index.ts`, with `Caller` from the auth-context types): the `Caller` type, including its `scope` field.
- `@tests/paths` (`tests/support/paths.ts`): `isDeployed('orders')` selects the floors.

## Notes
- The floors use the same guard as `check-references.ts`. A suite that silently reads zero cases would report a clean model forever.
- Allow and deny counts are floored separately because an evaluator that refuses everything would pass every deny case.
- `subject()` is applied to plain objects. The cases describe rows (attributes from YAML, as in a query filter), not class instances.
- Without the shop (core tiers only), the lower floors apply, because the shop's cases make up more than half the file.
