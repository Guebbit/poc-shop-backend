---
source: src/modules/antibot/openapi.root.yaml
generated_at: 2026-12-14T12:06:08.088276+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/openapi.root.yaml

## Purpose
An OpenAPI fragment that extends the root contract's `Config` schema (the response of `GET /config`) with the `antibot` module's human-challenge setup. A client reads this setup before submitting a guarded form. The fragment isn't a standalone document. The bundler merges it into the root contract, and it is removed together with the module.

## Key elements
- `x-extends: Config: [ConfigAntibot]`: tells the bundler to add `ConfigAntibot` to the root `Config` schema.
- `components.schemas.ConfigAntibot`: a schema that makes `antibot` a required property.
- `antibot` property: a `$ref` to `AntibotConfig` in `./openapi.yaml`.

## Relationships
- `src/modules/antibot/openapi.yaml`: the module's own contract. It defines the `AntibotConfig` schema that this fragment references through `./openapi.yaml#/components/schemas/AntibotConfig`.

## Notes
- Because `antibot` is `required`, `Config` responses must include it whenever the module is present.
- Keeping this fragment in the module means that removing the module also removes its `Config` contribution. The root contract needs no edit.
- The file's header comment says the bundler merges it into the root contract. The merge code itself isn't visible here.
