---
source: src/modules/shop/module.ts
source_sha256: d5a9652397fd15b4ec40915a8c3124d2c6eb8acba171365be668071279f46692
context_sha256: c85f162b34a33c4947a7cc0ec4e0a5b8d06fa1b81d432cc7f7b469f771991d4d
generated_at: 2026-12-14T14:14:21.498874+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/module.ts

## Purpose
Declares the `shop` module's manifest entry for the kernel registry. The module publishes the shop's own settings (once) and exposes a single public route. Its config slice acts as the boot gate: the time zone is required, and so is the operator's phone, which the `site` module leaves optional (the withdrawal notice prints it).

## Key elements
- **Default export**: an object that `satisfies AppModule` with:
  - `name: 'shop'`
  - `mounts: [{ basePath: '/shop', routes: router }]`: mounts the router from `./routes` at `/shop`.
  - `languageNeutralReads: ['/shop']`: marks `/shop` as a language-neutral read path.
  - `config: [shopConfig.slice]`: contributes the config slice from `./config` to the boot gate.
  - `personalData: 'none'`: the module collects no personal data; everything in it is the deployer's own configuration.

## Relationships
- **`src/kernel/registry.ts`**: provides the `AppModule` type that the manifest must satisfy.
- **`src/modules/shop/routes.ts`**: supplies the `router` mounted at `/shop`.
- **`src/modules/shop/config.ts`**: supplies `shopConfig`; its `.slice` is registered as this module's config.
- **`src/modules/shop/tests/unit/config.test.ts`**: unit tests for the config (does not import this file directly in the visible content).
- **`src/modules/site/module.ts`**: the phone setting is optional there and required here.
- Other neighbors (`payments`, `products`, `returns`, `shop-tasks`, `stats` modules): no direct imports are visible in this file.

## Notes
- No persistence: the module has no collection, per the `personalData: 'none'` comment.
- Further context is referenced in `docs/modules/shop.md#its-neighbourhood`.
