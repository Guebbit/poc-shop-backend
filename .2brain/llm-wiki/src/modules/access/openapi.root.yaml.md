---
source: src/modules/access/openapi.root.yaml
source_sha256: 3ab0e323bf82faf64cc5c067d316594e790d26115beed1a5c8a79944f611db1c
context_sha256: 7dd747f729f8c663e53a8b9b8205aff9a8d4b5d89bfc40566a070740dc16fc84
generated_at: 2026-12-14T11:23:11.592667+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/access/openapi.root.yaml

## Purpose
An OpenAPI fragment that extends the root contract's `AccountView` schema (the response of `GET /account`) with what the caller may do. It is not a standalone document. The bundler merges it into the root contract (via `x-properties-from`, handled in `scripts/contracts/openapi-extensions.ts`). It lives inside the `access` module, so removing the module removes this contribution too.

## Key elements
- `x-extends.AccountView: [AccountViewAbilities]`: tells the bundler to add the properties of `AccountViewAbilities` to the root `AccountView` schema.
- `components.schemas.AccountViewAbilities`: a partial schema that makes `abilities` a required property.
- `abilities`: a `$ref` to `Abilities` in `./openapi.yaml#/components/schemas/Abilities`.

## Relationships
- `src/modules/access/openapi.yaml`: this file's only referenced neighbor. It defines the `Abilities` schema that `abilities` points to. This fragment adds that schema to the root contract's account view.

## Notes
- The `$ref` is relative to this file, so the file must stay next to `openapi.yaml`.
- The extension is a mixin on the root `AccountView`. The root contract itself does not need to know about `access`.
