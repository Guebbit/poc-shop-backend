---
source: src/modules/site/openapi.root.yaml
source_sha256: 9ae3dde0d3056d9652ae18c1cbd14c24f3a6cc62783715384e66d9bc38ebdb1c
context_sha256: 062e2b017e61cf2ecb5295f97d1d02ab1ff5cc53f015aba99004b381ddf3811a
generated_at: 2026-12-14T14:15:29.139994+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/openapi.root.yaml

## Purpose
A contract fragment that declares what the `site` module adds to the root API contract's `Config` schema (the response of `GET /config`): the operator's legal identity, once it has been set. It keeps this addition inside the module, so it is removed along with the module.

## Key elements
- `x-extends: Config: [ConfigSite]` — an extension directive that tells the bundler to add the `ConfigSite` schema's properties to the root `Config` schema.
- `components.schemas.ConfigSite` — the added schema. It has a single property, `operator`.
- `operator` — a `$ref` to `Operator` in `./openapi.yaml#/components/schemas/Operator`.

## Relationships
- `src/modules/site/openapi.yaml`: the sibling module contract. It defines the `Operator` schema that the `operator` property references.

## Notes
- This is a fragment, not a standalone OpenAPI document. It has no `openapi` or `info` header and is only meaningful after the bundler merges it into the root contract (per the header comment, via `x-properties-from`).
- The header comment says the operator is present "once set", so the field is conditional on the operator's identity having been configured. The fragment itself does not mark it as required or optional.
