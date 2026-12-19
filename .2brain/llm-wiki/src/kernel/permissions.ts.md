---
source: src/kernel/permissions.ts
source_sha256: 9b7da6373344ef3241a88d9ea74acd1849c9571baac416e1efb6623288dbc120
context_sha256: 061a93aa91b5346b4592e5a8753c608395df43008b229888445f38f365c35eef
generated_at: 2026-12-19T11:08:28.845829+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/permissions.ts

## Purpose
Loads and validates the declared permission model from two shared YAML artefacts (`shared/authorization-keys.generated.yaml` and `shared/rules/authorization-roles.generated.yaml`), which the PHP twin also reads. It models the CanCan/Solidus layers: a **rule** (one action on one subject, id `<action>:<subject>`), a **set** (a named bundle of rules) and a **role** (a list of sets). Roles are data and permissions are code. A deployment cannot invent a rule, and `assertDeclared` enforces this. The files are read once at import, so a malformed file throws at boot instead of on a request.

## Key elements
- `ruleId(action, subject)` returns the `action:subject` id string. Every list of rules uses this spelling: role permissions, credential permissions, audit rows and conformance fixtures.
- `PermissionRule` is the declared rule shape. Its fields are `module`, `subject`, `action`, `scope`, `description`, and the optional `stepUp`, `conditions`, `deniedCode` and `credential`.
  - `stepUp` sets how recently the session must have been proved.
  - `conditions` is an ABAC filter fragment, with `$caller.<field>` substituted from the resolved caller.
  - `deniedCode` is a rule-specific error code used in place of the generic `FORBIDDEN`.
  - `credential: false` means the rule cannot be minted onto a credential.
- `PermissionSet` is a named bundle of rule ids declared by a module.
- `PresetRole` is a role the seeders create. It holds `sets`, `permissions` (the rules those sets expand to, computed once on read) and an optional `assignable` flag. `assignable: false` marks roles such as `system`.
- `AUDIENCE_NAMES`, `AudienceName` and `AudienceRole` define the three audience roles: `guest`, `unverified` and `customer`. They are never stored or granted. `audienceOf` picks one per request from the session and the account's `verifiedAt`.
- `keysDocumentSchema` and `rolesDocumentSchema` are the exported Zod schemas for the two YAML documents.
  - `keysDocumentSchema` has a `superRefine` check that every action named in `implies` appears in `actions:`.
  - `rolesDocumentSchema` makes `audience` a strict object keyed by `AUDIENCE_NAMES`, so an unknown audience is refused.
- The module re-exports the vocabulary types `ActionOn`, `PermissionAction`, `PermissionRuleId`, `PermissionSetName`, `PermissionSubject` and `StepUpTier` from `@api/permission-vocabulary`.
- Internally, `SHARED` points at the repo-root `shared/` directory. A helper parses each file against its schema and reports the file and path through `z.prettifyError`.

## Relationships
- It imports the generated vocabulary (actions, subjects, set names, scopes and step-up tiers) from `@api/permission-vocabulary`. It imports `DEPLOYMENT_TENANT_ID` from `@kernel/access/tenant` and the caller and authorization types from `@types`.
- Its stated neighbours are `src/kernel/ability.ts`, `src/kernel/access/query.ts`, `src/kernel/config.ts`, `src/kernel/middlewares/authorizations.ts` and `src/kernel/staff-read.ts`. I can't see their code, so I can't say exactly how they use this module.
- Several neighbours sit in the authorization pipeline: `scripts/contracts/generate-shared-rule-schemas.ts`, `scripts/contracts/permission-security.ts`, `scripts/docs/generate-role-matrix.ts`, `src/modules/access/services/grants.ts` and `src/modules/access/services/memberships.ts`. The access and account-tasks tests also relate to it. The visible portion of the file does not show their exact use.

## Notes
- No wildcard exists. `manage` is deliberately not an action any rule can declare.
- `deniedCode` is a plain `string` here. It is checked against the generated error-code catalogue by `tests/cross-cutting/authorization-keys.test.ts`. Checking it here would create a boot-order cycle with `npm run regenerate`'s `contracts:bundle` step, which loads this module before `@api/error-codes` exists.
- Several Zod enums are built from the YAML's own generated lists. They only narrow types and cannot reject what the YAML declares.
- A rule with `stepUp` or a platform scope cannot be minted onto a credential. `credential: false` marks rules no credential-reachable route asks for.
- The YAML must not be parsed per request, because that would put parsing on the hot path of every authorization decision.
