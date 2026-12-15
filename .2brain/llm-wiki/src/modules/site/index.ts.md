---
source: src/modules/site/index.ts
source_sha256: 80be2d76e56779eabdceb094a26c315e73e187c1d621637a8d8c638218417605
context_sha256: 76740288938a5623e22d143d03d96e50bd82cfb0893fc301f61cb0f23436be95
generated_at: 2026-12-14T14:15:16.995337+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/index.ts

## Purpose
Public barrel for the `site` module. It is the only surface sibling modules may import from `site`. It publishes the operator identity that other modules print. The module's wiring (`module.ts`, `config.ts`) is deliberately not exported here.

## Key elements
- `export * from './services'`: re-exports everything from `src/modules/site/services/index.ts`. This is the file's only code.

## Relationships
- **`src/modules/site/services/index.ts`**: the sole source of the barrel's exports. Whatever that file exports becomes the module's public API.
- The invoicing, orders and shop neighbors (`src/modules/invoicing/config.ts`, `src/modules/invoicing/services/issue-invoice.ts`, `src/modules/orders/config.ts`, `src/modules/orders/emails.ts`, `src/modules/shop/config.ts`, `src/modules/shop/service.ts`) are linked to this file in the dependency graph. The file's content doesn't show how they use it. The header says the barrel is what sibling modules import, and it describes the operator identity as something "other modules print".

## Notes
- The header comment references `docs/modules/site.md#operator-identity` and `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` for the cross-module import rule and the "published language" convention.
- To expose something new to other modules, export it through `./services`. Don't add module wiring to this barrel.
