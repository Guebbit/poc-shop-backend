---
source: src/modules/orders/config.ts
source_sha256: f6993169f0ab3428e2ee77f90e2451ade8974bb0567c3e8c0ed61378a29b01c5
context_sha256: 74350d5ca9c05a883948b4c6187fe1b3407c254a00017e1c3dcda5107e5c266f
generated_at: 2026-12-15T06:19:03.318882+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/config.ts

## Purpose
Defines the orders module's configuration (withdrawal window, data retention, line caps, export limit, purchase-hold thresholds) and the module's links into the paired frontend. Every value is read per call through a getter rather than captured at import. A test can therefore vary any of them per case, and a deployment changes one with a restart.

## Key elements
- `ordersConfig`: the `defineConfig` result for module `orders`, with `NODE_*` env fields declared via `int`/`text`. Its `check` is `requireOperator('the orders module')`, so the operator identity from `site` is required at boot.
- `maxAdminOrderLines()` and `maxAdminOrderLineQuantity()`: the admin-order line count and per-line quantity caps. Each is the configured value, clamped to the contract's ceiling (`createOrderBodyItemsMax`, `createOrderBodyItemsItemQuantityMax`).
- `withdrawalPeriodDays()`: the withdrawal window. The default is 30 and the minimum is 21 (the legal floor is 14).
- `orderPiiDaysAfterGuarantee()`: days a delivered order keeps the buyer after `conformityUntil`. The default is 0.
- `orderPiiDaysUndelivered()`: days a paid but undelivered order keeps the buyer, counted from `paidAt`. The default is 540.
- `orderEventTextRetentionDays()`: retention for staff free text on timeline rows. The default is 1095.
- `orderExportMaxRows()`: the CSV export row cap. The default is 20,000, and an export over it answers 422.
- `purchaseHoldCancelCount()` and `purchaseHoldWindowDays()`: the number of cancellations that triggers a purchase hold (default 3, minimum 2) and the window they are counted in (default 7 days).
- `orderPagePath(id)`: builds the bare frontend path for an order. It substitutes `{id}` in `NODE_FRONTEND_LINK_ORDER` with the URL-encoded id.
- `orderFrontendLink({ locale, id })`: the full link to the order page, built with `frontendLink` over `orderPagePath`.
- `contactFrontendLink(locale)`: the link to the frontend contact page, built from `NODE_FRONTEND_LINK_CONTACT`. The purchase-hold mail uses it as the way to reach a person (GDPR Art. 22(3)).

## Relationships
- `src/infrastructure/config/define.ts` and `src/infrastructure/config/fields.ts` supply `defineConfig`, `int` and `text`.
- `src/infrastructure/http/frontend-link.ts` supplies `frontendLink`, `linkTemplate` and `ownLinkRows`. It does not know `orders` exists, so this file owns the order and contact link templates, with defaults read through `ownLinkRows('links', ...)`. `src/infrastructure/config/shared-rules/frontend-links.ts` is a neighbor in the graph, but the file content does not show how the two interact.
- `requireOperator` comes from the `site` module, which this file imports.
- The remaining neighbors (`src/modules/orders/module.ts`, `src/modules/orders/emails.ts`, `src/modules/orders/services/*`, `src/modules/delivery/services/notify.ts`, `scenarios/flows/shop-history.ts`) sit on the dependency graph with this file. They are presumably consumers of the getters, but the file content does not show which getter each uses.

## Notes
- VAT rates are not configured here. `products` resolves them and `orders` only freezes the number.
- The shop's identity, currency and return address live in `shop`. The operator identity belongs to `site`.
- `orderPagePath` uses a function replacer so that `$&` in an id is treated as text, not a replacement pattern.
- Where a configured value exceeds the contract ceiling, the line caps are silently clamped.
