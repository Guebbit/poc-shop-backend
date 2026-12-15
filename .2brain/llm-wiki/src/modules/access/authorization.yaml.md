---
source: src/modules/access/authorization.yaml
source_sha256: 00541d996fb9875b9c1ee415963434138889e7b688d2ad63c9763de2de641ba4
context_sha256: 4832e880e12747e54e7317d77f980b02b2ca434533b7c1cb0b07c06e589b1df2
generated_at: 2026-12-14T11:22:24.603370+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/authorization.yaml

## Purpose
Declares the authorization rules and permission sets owned by the `access` module. It currently defines a single rule, `assign:Role`, which protects staff accounts: it governs who can grant or revoke a staff role, and who can edit, ban or erase an account that already holds one.

## Key elements
- **Rule `assign` on subject `Role`** (module `access`, scope `tenant`, `credential: false`):
  - Lets the holder hand a staff role to an account or take it away. It also lets them edit, ban or erase an account that holds a staff role.
  - `stepUp: critical`: requires a fresh login at the same tier as minting an API key.
  - `deniedCode: ROLE_MANAGEMENT_REQUIRED`: callers without it get this code instead of a bare `FORBIDDEN`.
  - The description says it is held by administrators.
- **Set `RoleManagement`** (module `access`): bundles the single rule `assign:Role`. It is described as handing a staff role out or taking it away, and changing an account that holds one.

## Relationships
- `src/modules/access/authorization-roles.yaml` and `shared/rules/authorization-roles.generated.yaml` are listed as graph neighbors. The content of this file does not reference either one, so this page does not describe how they interact with it.

## Notes
- Other `users` rules only change customers. Because of this, a moderator who may erase accounts cannot erase an administrator's.
- A role is described as a bundle of permission sets and nothing else, so there is no level to rank.
