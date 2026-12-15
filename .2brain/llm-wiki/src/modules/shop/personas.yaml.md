---
source: src/modules/shop/personas.yaml
source_sha256: cfeb9188fe15b89d28137bf2b314295d224b06551a709127f5487cd2122471aa
context_sha256: 62f0c5fc54397b82d223cbc1c5ac052ee8e1706b11c5c06f855517573c114bcd
generated_at: 2026-12-14T14:14:38.399557+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/personas.yaml

## Purpose
Defines the `warehouse` demo account for the shop module. Per its header comment, `npm run regenerate` merges it into `shared/scenarios/personas.generated.yaml`, placing it after the `manager` account.

## Key elements
- `accounts.warehouse`: the single account defined here.
  - `after: manager`: ordering hint for where the account is placed in the generated file. It is not written out.
  - `email` / `username`: `warehouse@example.com` / `warehouse`.
  - `defaultPassword`: `Demo-Warehouse1!` (a demo credential).
  - `memberships`: one entry, `{ scope: tenant, role: warehouse }`.
  - `state`: `verified: true`, `active: true`, `twoFactor: false`, `authenticator: true`, `pendingEmail: null`, `analyticsConsent: false`.

## Relationships
- `src/modules/shop/authorization-roles.yaml`: the membership's `role: warehouse` is a role name. The roles file is the neighbor in the dependency graph, so it presumably defines that role. This file doesn't show the role's definition.

## Notes
- This file is a source fragment. The merged output is `shared/scenarios/personas.generated.yaml`, which is produced by `npm run regenerate`. Edit this file, not the generated one.
- `after: manager` refers to a `manager` account that is not defined in this file.
- `twoFactor: false` while `authenticator: true` is as written in the file. The file doesn't explain how the two flags relate.
