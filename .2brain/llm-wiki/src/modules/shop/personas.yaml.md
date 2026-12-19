---
source: src/modules/shop/personas.yaml
source_sha256: cfeb9188fe15b89d28137bf2b314295d224b06551a709127f5487cd2122471aa
context_sha256: de2b1d8e6638f828a3cdc5ae8e6fb836f2e1a555ec2bed6c23b5fffb37ed5182
generated_at: 2026-12-19T12:12:07.748321+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/personas.yaml

## Purpose
Defines the "warehouse" demo account for the shop module. Its entry is merged into `shared/scenarios/personas.generated.yaml` by `npm run regenerate`, and it is placed right after the `manager` account.

## Key elements
- `accounts.warehouse`: the single account defined here.
  - `after: manager`: positioning hint for the merge. It is not written to the generated output.
  - `email` / `username`: `warehouse@example.com` / `warehouse`.
  - `defaultPassword`: the demo password, stored in plain text (`Demo-Warehouse1!`).
  - `memberships`: one entry with scope `tenant` and role `warehouse`.
  - `state`: initial flags:
    - `verified: true`
    - `active: true`
    - `twoFactor: false`
    - `authenticator: true`
    - `pendingEmail: null`
    - `analyticsConsent: false`

## Relationships
- `src/modules/shop/module.ts` is the only graph neighbor. The file content doesn't show how the two interact, so I can't say more than that they are related in the dependency graph.

## Notes
- The generated `personas.generated.yaml` is the output. Edit this source file and re-run `npm run regenerate` instead of editing the generated file.
- `twoFactor: false` together with `authenticator: true` means two-factor login is off, but an authenticator is already set up.
- `after: manager` assumes a `manager` account exists in the merged scenarios. Its definition isn't in this file.
