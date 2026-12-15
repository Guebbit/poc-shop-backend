---
source: src/modules/site/module.ts
source_sha256: 5de9d025179905b854a58da84a72d46f62b44d694037c7ff49898d64cfe400cc
context_sha256: 019be18beb9bf2ad0a6a605560284b0c96c62d6326332ce2d44a9d59575f52ad
generated_at: 2026-12-14T14:15:21.701138+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/module.ts

## Purpose
Manifest entry for the `site` module. It publishes the site operator's provider identity as `operator` on `GET /config`, once the deployment has set the five required `NODE_LEGAL_*` variables. The module has no routes and no persistence, and it refuses nothing at boot.

## Key elements
- **Default export** – an object that `satisfies AppModule` with:
  - `name: 'site'`
  - `config: [siteConfig.slice]` – registers the module's config slice, taken from `./config`.
  - `publicConfig()` – calls `operatorIdentityIfSet()`. It resolves to `{ operator }` when an identity is returned, otherwise to `{}`, so there is no `operator` member until all five variables are set.
  - `personalData: 'none'` – declares that the module has no collection, because the identity is configuration and not stored data.

## Relationships
- `src/kernel/registry.ts` – provides the `AppModule` type that the manifest must satisfy.
- `src/modules/site/config.ts` – provides `siteConfig`, whose `slice` is registered as this module's config.
- `src/modules/site/services/operator-identity.ts` – provides `operatorIdentityIfSet`, which supplies the `operator` value. Its behavior is covered by `src/modules/site/tests/unit/operator-identity.test.ts`.
- `src/modules/shop/module.ts`, `src/modules/shop/tests/unit/config.test.ts` and `src/modules/users/module.ts` are graph neighbors. This file does not import them or reference them directly.

## Notes
- `publicConfig` returns a `Promise` via `Promise.resolve`, even though the work is synchronous.
- Further documentation is referenced at `docs/modules/site.md#operator-identity`.
