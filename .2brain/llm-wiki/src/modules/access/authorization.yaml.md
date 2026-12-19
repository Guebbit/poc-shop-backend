---
source: src/modules/access/authorization.yaml
source_sha256: 00541d996fb9875b9c1ee415963434138889e7b688d2ad63c9763de2de641ba4
context_sha256: 5dbfd52af1749ceb4d4b4867a7d6f1fa98bbda8f8dcdbe6640bc9ee5ecbc4f1d
generated_at: 2026-12-19T11:09:38.223646+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/authorization.yaml

## Purpose
Declares the authorization rules and permission sets that the `access` module contributes. Currently it defines a single permission, `assign:Role`, which guards the management of *people* (staff-role holders), and a single set that exposes it.

## Key elements
- **Rule `assign` on `Role`** (module `access`, scope `tenant`, `credential: false`): lets the holder give a staff role to an account or remove it. It also lets them edit, ban or erase an account that already holds a staff role. It is described as held by administrators.
  - `stepUp: critical`: changing a person's powers requires a fresh login at the same tier as minting an API key.
  - `deniedCode: ROLE_MANAGEMENT_REQUIRED`: a caller without the permission gets this specific code instead of a bare `FORBIDDEN`.
- **Set `RoleManagement`** (module `access`): bundles the single rule `assign:Role`.

## Relationships
- `authorization-roles.yaml` and `module.ts` are listed as graph neighbors, but this file contains no explicit reference to either. The `RoleManagement` set is the kind of permission set a role can bundle, since the comments say a role is "a bundle of permission sets and nothing else".

## Notes
- Other rules in the users area only affect customers. `assign:Role` is the only permission that protects staff accounts. A moderator who may erase accounts therefore cannot erase an administrator's account.
- Roles have no level or rank. Authority comes only from which permission sets a role contains.
