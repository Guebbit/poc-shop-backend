---
source: src/modules/access/openapi.yaml
source_sha256: 1ac3b6a23c934d2091558ac3ebc8b24c8c7413a662953844bffb849a487e8d42
context_sha256: 07d6ff1691cfeea977261732d4c65c93acf14829f33cf05936c288460a9612ed
generated_at: 2026-12-14T11:23:18.957929+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `access` module. It declares no HTTP routes (`paths: {}`). It only supplies shared component schemas that describe what a caller may do (CASL permission rules), plus an `x-personal-data` declaration for the account data export.

## Key elements
- **`x-personal-data.roles`**: this module's section of the account data export. It is an array of `{role, scope}` objects (`additionalProperties: false`), where `scope` is `tenant` or `platform`. The tenant id is deliberately left out because the deployment ships a single tenant. Roles live in membership rows, not on the user document, so `profile` alone doesn't show what an account may do.
- **`Abilities`**: the caller's permissions. Required fields: `tenant`, `platform`, `version`, `grantableRoles`, `secondFactorRequired`. Optional field: `tenantId`.
  - `tenant` and `platform` are separate `PackedRules` lists. Both scopes are always answered, because a client renders tenant and platform screens together. The lists never merge, so a client builds one ability per scope.
  - `tenantId` is the tenant the `tenant` rules apply to. It is absent for a pure platform operator with no tenant membership.
  - `version` is an integer (minimum 1). It is the permission model's version and changes when the rules change, not when a role does. Clients use it to invalidate caches.
  - `grantableRoles` lists the tenant-scope roles the caller may assign through `POST`/`PUT`/`PATCH /users`. It uses the order in `authorization-roles.generated.yaml` and the same rule as the write's `403`/`422` answers.
  - `secondFactorRequired` is `true` when the caller holds a staff role that grants nothing yet because no authenticator app is armed. A client then shows an enrolment prompt instead of a staff menu.
- **`PackedRules`**: an array of packed CASL rules, in the form `[action, subject, conditions|0, inverted 1|0, fields, reason]`. Trailing absent members are omitted. Each rule is an array whose items are `oneOf` string, integer (`0` or `1`), or object, because OpenAPI 3.1 has no tuple type here.

## Relationships
- `shared/rules/authorization-roles.generated.yaml`: its role declaration order defines the order of `grantableRoles`.
- `src/modules/account/openapi.yaml`: the header comment says `account` carries the rules on `GET /account`, the sign-in answers and the refresh answer. The role list is this module's section of the account data export.
- `src/modules/access/openapi.root.yaml`: a graph neighbor. The file content doesn't show how the two interact.

## Notes
- The client's copy of the rules has no authority. It only decides what to render, and every request is re-evaluated server-side. The same applies to `grantableRoles`.
- A tenant rule can never satisfy a platform key, and the reverse is also impossible. The description attributes this to the one invariant in `shared/authorization-keys.generated.yaml`.
- `PackedRules` is shared by `tenant` and `platform` through `allOf` with a `$ref`, so each property can carry its own description.
