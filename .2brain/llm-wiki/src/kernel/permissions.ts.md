---
source: src/kernel/permissions.ts
source_sha256: 9b7da6373344ef3241a88d9ea74acd1849c9571baac416e1efb6623288dbc120
context_sha256: c47ca270d9c5ffcad9b36bfb8cf45cf4c13df3357569b96703abb524aaf9ce1a
generated_at: 2026-12-14T11:21:16.500355+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/permissions.ts

## Purpose
Declares the permission model's rules, sets and preset roles. It loads them once at import from two shared YAML artefacts, `shared/authorization-keys.generated.yaml` and `shared/rules/authorization-roles.generated.yaml`. The PHP twin reads the same files. The model follows CanCan/Solidus: a rule is one action on one subject, a set is a named bundle of rules, and a role is a list of sets. Roles are data and permissions are code. A deployment cannot invent a rule, and `assertDeclared` is where that is enforced. A malformed file throws at boot, not on the first request that needs it.

## Key elements
- `ruleId(action, subject)`: builds the canonical `action:subject` id, for example `display:Note`. The same spelling is used for role permissions, credential permissions, audit rows and fixtures.
- `PermissionRule` (interface) and its Zod schema: one declared rule with these fields:
  - `module`, `subject`, `action`, `scope` and `description`.
  - `stepUp`: the tier of recent session proof the rule demands.
  - `conditions`: an ABAC filter fragment, with `$caller.<field>` substituted from the resolved caller.
  - `deniedCode`: a rule-specific refusal `errors[].code` that replaces the generic `FORBIDDEN`.
  - `credential`: `false` means an API key cannot be minted with the rule.
- `PermissionSet` (interface) and its schema: a named bundle holding rule ids.
- `PresetRole` (interface): a seeded role with its `sets`, its expanded `permissions`, and an optional `assignable` flag. `assignable: false` marks roles such as `system`.
- `AUDIENCE_NAMES` / `AudienceName`: `guest`, `unverified` and `customer`. These roles are never stored or granted. `audienceOf` picks one per request.
- `AudienceRole` (interface): an audience role's title, description, sets and expanded permissions.
- `keysDocumentSchema`: the Zod schema for the keys YAML. A `superRefine` check requires every action named in `implies` to appear in the document's `actions:` list.
- `rolesDocumentSchema`: the Zod schema for the roles YAML. Its `audience` block is strict and built from `AUDIENCE_NAMES`.
- Type re-exports from `@api/permission-vocabulary`: `ActionOn`, `PermissionAction`, `PermissionRuleId`, `PermissionSetName`, `PermissionSubject` and `StepUpTier`.
- `SHARED`: the path to the repo-root `shared/` directory, resolved from `__dirname`.

## Relationships
- Imports the generated vocabulary lists (`AUTHORIZATION_SCOPES`, `PERMISSION_ACTIONS`, `PERMISSION_SET_NAMES`, `PERMISSION_SUBJECTS`, `STEP_UP_TIERS`) from `@api/permission-vocabulary`. The Zod enums and the types draw on those lists.
- Imports `DEPLOYMENT_TENANT_ID` from `src/kernel/access/tenant.ts` and caller and auth types from `@types`.
- The graph also lists these as related neighbors:
  - `src/kernel/ability.ts`
  - `src/kernel/access/query.ts`
  - `src/kernel/middlewares/authorizations.ts`
  - `src/kernel/staff-read.ts`
  - `src/kernel/config.ts`
  - the `src/modules/access` services and tests
  - `src/modules/account/roles.ts`
  - the `scripts/contracts` and `scripts/docs` generators
- The visible part of the file does not show how these use it.

## Notes
- Everything is read once at import. The YAML never changes while the process runs, and parsing it per request would put YAML on the hot path of every authorization decision.
- The `PermissionAction` type excludes `manage`. There is no wildcard action.
- `deniedCode` is a plain `string` here on purpose. The code is checked against the generated error-code catalogue in `tests/cross-cutting/authorization-keys.test.ts`, not at boot. At boot `@api/error-codes` may not exist yet, because `regenerate`'s `contracts:bundle` step loads this module to build its sample client collections.
- `stepUpTierSchema` is circular at runtime. Its list is the YAML's own `stepUp:` keys, so it narrows the type but cannot reject a tier the YAML declares. The same holds for the subject, action and set-name enums.
- A rule is mintable on a credential unless `credential: false`, it is a platform rule, or it carries a `stepUp` tier. A credential can never satisfy a platform rule or a step-up tier.
- Rule ids are unique across declared rules, and this is checked when the file is read.
- `keysDocumentSchema` and `rolesDocumentSchema` are exported so unit tests can assert on malformed fixtures directly.
