---
source: src/modules/antibot/openapi.root.yaml
source_sha256: 75cd76c1ebe67c555842c07923bef6a6572c90bc4e24bc7a7f09f56765b5038e
context_sha256: d8a10327c63dac6adfffd353d592606fd3d8e1781a89cc4f455c3877bebb148c
generated_at: 2026-12-19T11:19:43.418701+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/openapi.root.yaml

## Purpose
An OpenAPI fragment that extends the root contract's `Config` schema (the response of `GET /config`) with the `antibot` module's human-challenge setup. Clients read this before submitting a guarded form. It is not a standalone document. The bundler merges it into the root contract, and it is removed together with the module.

## Key elements
- `x-extends: Config: [ConfigAntibot]` — tells the bundler to add `ConfigAntibot` to the root `Config` schema.
- `components.schemas.ConfigAntibot` — makes `antibot` a required property, so `Config` must always include it.
- `antibot` property — a `$ref` to `AntibotConfig` in `./openapi.yaml`.

## Relationships
- `src/modules/antibot/openapi.yaml` — the module's main spec. It defines the `AntibotConfig` schema that this fragment references.
- `src/modules/addresses/openapi.yaml`, `src/modules/api-keys/openapi.yaml` and `src/modules/cart/openapi.yaml` are listed as graph neighbors. This file doesn't reference them directly.

## Notes
- The fragment is only meaningful after bundling. It can't be validated on its own as a full OpenAPI document.
- The header comment names the bundler mechanism `x-properties-from` (implemented in `scripts/contracts/openapi-extensions.ts`), but the file itself uses `x-extends`. The comment doesn't say how the two relate, so check that script for the exact handling.
- Because `antibot` is `required`, removing the module removes this fragment too. That keeps `Config` from requiring a property that no longer exists.
