---
source: src/modules/shop/module.ts
source_sha256: d5a9652397fd15b4ec40915a8c3124d2c6eb8acba171365be668071279f46692
context_sha256: 8e752d28711c6f1462fe092207e013516fe6c9acd441b1cbe320d4a539f1022a
generated_at: 2026-12-19T12:12:03.306687+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/module.ts

## Purpose
Manifest entry for the `shop` module. It publishes the shop's own settings once and registers them with the kernel. The module mounts one public route group and contributes a config slice to the boot gate. The time zone and the operator's phone are required. `site` leaves the phone optional, and the withdrawal notice prints it.

## Key elements
- **Default export**: an object checked with `satisfies AppModule` (type from `@kernel/registry`). Its fields are:
  - `name: 'shop'`
  - `mounts`: a single mount at `basePath: '/shop'` that serves the `router` from `./routes`.
  - `languageNeutralReads: ['/shop']`: declares `/shop` as a language-neutral read path.
  - `config: [shopConfig.slice]`: contributes the config slice from `./config` to the boot gate.
  - `personalData: 'none'`: the module has no collection. Everything in it is the deployer's own configuration, and it has no persistence.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type that the manifest must satisfy.
- `src/modules/shop/routes.ts`: supplies the `router` mounted at `/shop`.
- `src/modules/shop/config.ts`: supplies `shopConfig`, whose `.slice` is registered in `config`.

The module file shows no direct imports of `cart`, `shop-tasks`, `site`, `personas.yaml`, or the config unit test. The file's doc comment references `site` only to explain the optional-versus-required phone setting.
