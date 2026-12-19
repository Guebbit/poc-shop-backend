---
source: src/modules/products/config.ts
source_sha256: 2c2986d95eafdfa5fbd70f409b6ff724dc5dbc9c9cc33ef01def6eb55578fe8f
context_sha256: 1877d11b9754475c40a2a143bd5e9eeabd9eeea02cf76f2f5e65b9da94e882f6
generated_at: 2026-12-19T12:04:32.084736+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/config.ts

## Purpose
Declares the `products` module's configuration, a single setting for the product page link template. It also exposes `productPagePath`, which turns that template into a concrete page path for a product id. The module doc says VAT rates are deliberately not configuration, because they are dated entries in `tax-rules`.

## Key elements
- `LINKS`: private. It reads this module's own row from `frontend-links.yaml` via `ownLinkRows('links', { product: linkTemplate })`.
- `productsConfig`: the config accessor, created with `defineConfig({ name: 'products', ... })`. It has one field, `NODE_FRONTEND_LINK_PRODUCT`, a `text` field whose default is `LINKS.product`. `{id}` in the template is replaced by the product's id.
- `productPagePath(id)`: calls `productsConfig()` on each call and replaces every `{id}` in `NODE_FRONTEND_LINK_PRODUCT` with `encodeURIComponent(id)`. It returns a path under the language segment, e.g. `products/65f0`.

## Relationships
- `src/infrastructure/config/define.ts` and `src/infrastructure/config/fields.ts` supply `defineConfig` and `text`, which build the config.
- `src/infrastructure/http/frontend-link.ts` supplies `ownLinkRows` and `linkTemplate`, which load the default template from the module's YAML links. The `src/infrastructure/config/shared-rules/frontend-links.ts` neighbor is not imported here. Its relation to this file is not visible in this file's content.
- `src/modules/products/sitemap.ts` and `src/modules/stock-alerts/service.ts` are the consumers named in the `productPagePath` doc comment: the sitemap and the back-in-stock mail both use it, so one setting moves both.
- `src/modules/products/index.ts` and `src/modules/products/module.ts` are in the same module. This file shows no direct interaction with either.
- `src/modules/products/tests/unit/product-page-path.test.ts` is the unit test for `productPagePath`.

## Notes
- The setting is read per call, not captured at import. This follows the pattern set by `src/modules/inventory/config.ts`.
- The replacer is a function, so a `$&` or similar sequence in an id is treated as literal text and not as a replacement pattern.
- The id is URL-encoded, but the rest of the template is used as-is.
