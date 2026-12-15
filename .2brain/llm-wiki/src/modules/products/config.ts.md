---
source: src/modules/products/config.ts
source_sha256: b1f493b02c53b87b54e277e239578cab61fd349edf70189bf999c52fbdc93f3b
context_sha256: f08c5b22d50d75efe1a599a0de9b08c24618720cc7430b969c1c7a6dad52d4f7
generated_at: 2026-12-14T13:49:23.556712+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/config.ts

## Purpose
Declares the `products` module's environment-backed configuration: the two VAT rates a deployment charges and the template for a product page's frontend path. Values are read per call rather than captured at import, so tests can vary a rate per case. A rate change reaches production only with a restart. The module owns this config because `resolveTaxRate` (`./tax`) is the only reader of the rates.

## Key elements
- `productsConfig`: the `defineConfig({ name: 'products', ... })` accessor with three settings:
  - `NODE_VAT_RATE_DEFAULT`: decimal, default `0.22`, valid in `[0, 1)`, required at boot.
  - `NODE_VAT_RATE_REDUCED`: decimal, default `0.1`, valid in `[0, 1)`, required at boot.
  - `NODE_FRONTEND_LINK_PRODUCT`: text, default taken from the module's own link row (`LINKS.product`). `{id}` is replaced by the product id.
- `vatRateDefault()`: returns the rate for a product with no `taxClass`. It is every product's fallback.
- `vatRateReduced()`: returns the rate for a product whose `taxClass` is `reduced`.
- `productPagePath(id)`: fills the product link template with the URL-encoded id and returns the path under the language segment, e.g. `products/65f0`.
- `LINKS` (internal): `ownLinkRows('links', { product: linkTemplate })`, the link row from the module's `frontend-links.yaml`.

## Relationships
- `src/infrastructure/config/define.ts` supplies `defineConfig`, and `src/infrastructure/config/fields.ts` supplies the `decimal` and `text` field builders.
- `src/infrastructure/http/frontend-link.ts` supplies `ownLinkRows` and `linkTemplate`. `src/infrastructure/config/shared-rules/frontend-links.ts` relates to the `NODE_FRONTEND_LINK_*` convention. This file doesn't import it.
- `src/modules/products/tax.ts`: `resolveTaxRate` is the only reader of the VAT rates. `orders` freezes the resulting rate onto a line and never reads a rate itself.
- `src/modules/products/sitemap.ts` and `src/modules/stock-alerts/service.ts` (the back-in-stock mail) both point at `productPagePath`, so one setting moves both.
- `src/modules/products/index.ts` and `src/modules/products/module.ts` sit next to this file in the module.
- `src/modules/products/tests/unit/config.test.ts` and `src/modules/products/tests/unit/product-page-path.test.ts` cover the config and the path helper.

## Notes
- The defaults (0.22 and 0.1) are for `NODE_ENV=test`, which skips the required-at-boot check. Every other deployment must set both rates, and the demo profile sets them itself.
- A rate of 1 or more is rejected, since it is treated as a typo.
- `productPagePath` uses a function replacer in `replaceAll`, so a `$&` in an id is literal text and not a replacement pattern.
- The pattern follows `src/modules/inventory/config.ts`.
