---
source: src/modules/antibot/openapi.root.yaml
source_sha256: 75cd76c1ebe67c555842c07923bef6a6572c90bc4e24bc7a7f09f56765b5038e
context_sha256: 9196abc774f9decd5d5316dd4e9b00a4897c4fadc36b42edde0ee06697dcd2d8
generated_at: 2026-12-15T06:11:33.635664+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/openapi.root.yaml

## Purpose
An OpenAPI fragment that extends the root contract's `Config` schema (returned by `GET /config`) with the antibot module's human-challenge setup. A client reads this setup before it submits a guarded form. The file is not a standalone document. The bundler merges it into the root contract, and it is removed together with the module.

## Key elements
- `x-extends: Config: [ConfigAntibot]` adds the `ConfigAntibot` schema to the root `Config` schema.
- `components.schemas.ConfigAntibot` makes the `antibot` property required. That property is a `$ref` to `AntibotConfig`.
- `antibot` property: `$ref: './openapi.yaml#/components/schemas/AntibotConfig'`. The actual config shape is defined in the sibling file, not here.

## Relationships
- `src/modules/antibot/openapi.yaml` defines `AntibotConfig`, which this fragment references. This file only attaches that schema to `Config`.

## Notes
- Because `antibot` is `required`, `Config` responses must include it whenever the module is present.
- The `$ref` path is relative to this file's location.
- The header comment says the bundler merges this fragment into the root contract.
