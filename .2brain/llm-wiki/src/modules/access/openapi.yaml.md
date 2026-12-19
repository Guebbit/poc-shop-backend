---
source: src/modules/access/openapi.yaml
source_sha256: 1ac3b6a23c934d2091558ac3ebc8b24c8c7413a662953844bffb849a487e8d42
context_sha256: a6147931811c8fcc60a7efa607c8da56a85c1361be92aa542af6cc609e410986
generated_at: 2026-12-19T11:10:02.208132+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/openapi.yaml

## Purpose
Module contract for `access` (OpenAPI 3.1.0, version `0.1.0`). The module has no HTTP routes (`paths: {}`), so the file only holds components: the schemas that describe a caller's permissions, plus one `x-personal-data` section. The `account` module uses these on `GET /account`, the sign-in answers and the refresh answer. The role list is also this module's section of the account data export.

## Key elements
- **`x-personal-data.roles`**: an array of `{role: string, scope: "tenant" | "platform"}` objects (`additionalProperties: false`). A role lives in a membership row, not on the user document, so `profile` alone doesn't show what an account may do. The tenant id is left out on purpose, because this deployment ships one tenant.
- **`components.schemas.Abilities`**: what the caller may do, as CASL packed rules. Required: `tenant`, `platform`, `version`, `grantableRoles`, `secondFactorRequired`.
  - `tenant` / `platform`: `PackedRules` for each scope. They are never merged. A client builds one ability per scope, and the platform one is empty for everyone but a platform operator.
  - `tenantId`: optional. It is absent when the caller has no tenant membership.
  - `version`: integer ≥ 1. It is the permission model's version, bumped when the rules change, not when a role does. Clients use it to invalidate caches, and one number covers both lists.
  - `grantableRoles`: the tenant-scope roles the caller may assign through `POST`/`PUT`/`PATCH /users`. They come in the order the generated roles file declares them. The list is computed by the same rule as the write's `403`/`422`.
  - `secondFactorRequired`: `true` when the caller holds a staff role that grants nothing yet because no authenticator app is armed. The client shows an enrolment prompt instead of a staff menu.
- **`components.schemas.PackedRules`**: an array of packed rules in the form `[action, subject, conditions | 0, inverted 1 | 0, fields, reason]`, with trailing absent members omitted. OpenAPI has no tuple, so each item is an array whose items are `oneOf` string, integer (`0` or `1`), or object.

## Relationships
- `src/modules/access/openapi.root.yaml` is the sibling file in the same module. The only link visible from this file is the shared `access` module location.
- `src/modules/account/openapi.yaml` carries the rules that use these components. Per the header comment, `account` applies them on `GET /account`, the sign-in answers and the refresh answer.

## Notes
- The client's copy of the rules has **no authority**. It only decides what to render, and every request and write is re-checked server-side.
- The packed format is what CASL's `unpackRules` takes. `0` stands in for an absent `conditions` or for `inverted: false` when a later member is present.
- The two scopes are published separately so that platform screens have their own rules to grey out. Otherwise they would be gated on a tenant key that happens to correlate.
- The descriptions cite two generated files under `shared/` (an authorization-keys file and an authorization-roles file). The keys file sets the invariant that tenant and platform rules never satisfy each other's keys. The roles file sets the role order.
