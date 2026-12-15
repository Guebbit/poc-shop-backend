---
source: src/modules/api-keys/module.yaml
source_sha256: 25c54a15df4627f1b8c4a608175fb8fa870bc09b86ae6386cfd8f4bfe93f1ef2
context_sha256: 05dacdade6b159911cb4363fd303240e4cc2738a67003448de800cd2dc2324af
generated_at: 2026-12-14T12:08:31.626818+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/module.yaml

## Purpose
Declares the metadata for the `api-keys` module: long-lived programmatic credentials that are scoped to the same permission model a session uses. It also declares which other modules this one depends on.

## Key elements
- `summary`: one-line description of the module.
- `subdomain: generic`: classifies the module's subdomain.
- `tags: [tier:core]`: marks the module as core tier.
- `dependsOn`: the modules it may depend on, each with the reason given in the file:
  - `access`: uses `rolesOf` to re-derive the minter's current role at check time.
  - `account`: used only for the sessions-revoked event it listens to, "never anything else".
  - `users`: provides the minter's current permissions at check time and last-use stamping. It also runs the erase hook.

## Relationships
- `src/modules/api-keys/module.ts` is the module's code. This YAML is its declarative manifest, and the `dependsOn` list covers the modules the code depends on.
- `src/modules/audit-logs/module.ts` and `src/modules/cart/module.ts` are neighbors in the dependency graph. The YAML's content doesn't show any direct interaction with them. Neither appears in `dependsOn`.

## Notes
- The `dependsOn` comments are deliberately narrow. The `account` dependency is limited to the sessions-revoked event.
- Permissions and role are re-derived at check time, using the minter's current state rather than a snapshot taken when the key was created.
