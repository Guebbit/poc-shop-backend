---
source: tests/cross-cutting/authorization-keys.test.ts
source_sha256: 5d286e1b81241d14aa1f1e27ae57af974cc1b83c07700a5f66ac30dacba08400
context_sha256: 2289283f1a79b8ec52986deae1396bb8617ac6445ecf3f24171cfcb88db07981
generated_at: 2026-12-14T15:23:02.330389+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/authorization-keys.test.ts

## Purpose
A static-consistency test suite for the shared permission artefacts (rule declarations, permission sets, preset roles, audience roles). It checks that the data the backends read is well-formed, so a role can't reference an undeclared rule and end up looking populated while granting nothing. It complements the neighbouring conformance suite (which checks the backends agree) and the runtime `assertDeclared` guard (which refuses the mistake at grant time).

## Key elements
- `declared`: set of all rule ids from `PERMISSION_RULES`.
- `audiences`: one `RoleLookup` per `AUDIENCE_NAMES` entry, with scope `tenant` and permissions from `AUDIENCE_ROLES`.
- `roles`: `PRESET_ROLES` plus `audiences`; the set of roles whose keys must be declared.
- `describe('the declared rules')`: checks ids are unique and equal `action:subject`. Subjects must be PascalCase and actions lower-case, because ids are stored in credentials. Ids must not contain `self` or `any`. Each `deniedCode` must exist in `ERROR_CODES`. `IMPLIED_ACTIONS` keys must be lower-case, each with at least one implied action.
- `describe('the permission sets')`: names are unique and PascalCase. Each rule a set bundles must be declared by the set's own module (via `findRule`). No declared rule may sit outside every set.
- `describe('the preset roles')`: for each role, parameterised with `it.each`, every permission passes `assertDeclared` and belongs to the role's own scope. Exactly two unrestricted tenant roles are expected, `admin` and `system`. `operator` is unrestricted in platform scope.
- `describe('assertDeclared')`: throws `/not declared/` for an unknown rule (`publish:Product`) and for a near-miss (`read:Products`). Returns the rule for `read:Note`.

## Relationships
- Imports from `src/kernel/permissions.ts` (via the `@kernel/permissions` alias): `PERMISSION_RULES`, `PERMISSION_SETS`, `PRESET_ROLES`, `AUDIENCE_NAMES`, `AUDIENCE_ROLES`, `IMPLIED_ACTIONS`, `findRule`, `ruleId`, `assertDeclared`, `isUnrestrictedRole` and the `RoleLookup` type. That module is the sole subject under test.
- Imports `ERROR_CODES` from `@api/error-codes` to validate each rule's `deniedCode`.
- A comment refers to `SYSTEM_ACTOR` in `src/kernel/permissions.ts` to explain why `system` is unrestricted.

## Notes
- `system` is expected to be unrestricted because it aliases `admin`'s sets in the YAML that defines the preset roles, so the two can't drift apart.
- The `operator` test pins a fact that holds today: platform scope declares exactly one rule (`read:ObservabilitySnapshot`). "Unrestricted" is derived (holds every rule in its scope), so `operator` qualifies trivially. It is not a super-admin and holds no tenant rules. If a second platform rule is added, the test fails on purpose, so the change is noticed.
- The test that no declared rule sits outside every set exists because a rule no set bundles grants nothing.
