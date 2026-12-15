---
source: src/modules/orders/config.ts
source_sha256: f6993169f0ab3428e2ee77f90e2451ade8974bb0567c3e8c0ed61378a29b01c5
context_sha256: 49b0955375dfe24626a6e794d2eb2edcd972ff2d684fffd4b3ba340bb771ae04
generated_at: 2026-12-14T13:18:40.793555+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/config.ts

## Purpose
Defines the orders module's configuration: the order rules (withdrawal window, PII and event-text retention, line caps, export size, purchase-hold thresholds) and the module's two links into the paired frontend (order page and contact page). Every value is read per call through getter functions rather than captured at import, so tests can vary any of them per case. A deployment corrects a value with a restart.

## Key elements
- `ordersConfig`: the `defineConfig` instance named `orders`. Its `check` is `requireOperator('the orders module')`, so the operator identity from `site` is required at boot. The shape declares these `NODE_*` settings (default, minimum):
  - `NODE_ADMIN_ORDER_MAX_LINES` (100, 1)
  - `NODE_ADMIN_ORDER_MAX_LINE_QUANTITY` (99,999, 1)
  - `NODE_WITHDRAWAL_PERIOD_DAYS` (30, 21)
  - `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE` (0, 0)
  - `NODE_ORDER_PII_DAYS_UNDELIVERED` (540, 1)
  - `NODE_ORDER_EVENT_TEXT_RETENTION_DAYS` (1095, 1)
  - `NODE_ORDER_EXPORT_MAX_ROWS` (20,000, 1)
  - `NODE_PURCHASE_HOLD_CANCEL_COUNT` (3, 2)
  - `NODE_PURCHASE_HOLD_WINDOW_DAYS` (7, 1)
  - `NODE_FRONTEND_LINK_ORDER` and `NODE_FRONTEND_LINK_CONTACT` (text; defaults come from the module's `frontend-links.yaml` rows)
- `maxAdminOrderLines()`: the line cap for an admin-created order, capped at the API contract's `createOrderBodyItemsMax`.
- `maxAdminOrderLineQuantity()`: the per-line quantity cap, capped at `createOrderBodyItemsItemQuantityMax`.
- `withdrawalPeriodDays()`: days a consumer has to withdraw.
- `orderPiiDaysAfterGuarantee()`: days a delivered order keeps the buyer after its legal-guarantee window (`conformityUntil`).
- `orderPiiDaysUndelivered()`: days a paid order that ended without delivery keeps the buyer, counted from `paidAt`.
- `orderEventTextRetentionDays()`: days a timeline row keeps staff-written free text, counted from the row's own instant.
- `orderExportMaxRows()`: the maximum rows in one CSV export. Over the cap the export answers 422.
- `orderPagePath(id)`: the order-page path template with `{id}` filled in and URL-encoded. It returns a bare path, not a URL.
- `orderFrontendLink({ locale, id })`: a full frontend link to an order page, built with `frontendLink(orderPagePath(id), locale)`.
- `purchaseHoldCancelCount()` and `purchaseHoldWindowDays()`: how many of a buyer's own cancellations inside the window trigger a purchase hold, and the window length in days.
- `contactFrontendLink(locale)`: a link to the frontend contact page, used as the way to ask a person about a purchase hold (GDPR Art. 22(3)).

## Relationships
- `src/infrastructure/config/define.ts` and `fields.ts` supply `defineConfig`, `int` and `text`, which declare the shape.
- `src/infrastructure/http/frontend-link.ts` supplies `ownLinkRows`, `linkTemplate` and `frontendLink`. This file owns the order and contact links because that infrastructure file doesn't know `orders` exists. `src/infrastructure/config/shared-rules/frontend-links.ts` is a related config neighbor.
- `@modules/site` supplies `requireOperator`, which makes the operator identity a boot requirement.
- Within the module, the neighbors `emails.ts`, `module.ts` and the `services/*` files (`crud`, `export`, `override`, `purchase-hold`, `purchase-hold-records`, `retention`, `index`) are related through the dependency graph. By their subject matter they are the likely consumers of these getters (for example, `export.ts` with the row cap and `retention.ts` with the PII and event-text days). This page doesn't show which getter each one calls.
- `src/modules/delivery/services/notify.ts` and `scenarios/flows/shop-history.ts` are also graph neighbors.

## Notes
- Read the getters rather than `ordersConfig()` fields, so tests can override values per case. A change in a deployment needs a restart.
- `NODE_WITHDRAWAL_PERIOD_DAYS` has a minimum of 21, although the legal floor is 14 (Consumer Rights Directive Art. 9). The margin is there so a weekend or holiday roll-over can never matter.
- The admin line and quantity caps are clamped to the contract's ceilings. A configured value above the ceiling has no effect, because the schema refuses first.
- The purchase-hold cancel count has a minimum of 2, because one cancellation is an ordinary change of mind.
- Event-text retention has its own clock, because the order's own clock starts only at erasure or inactivity. Otherwise a live customer's text would never go.
- `orderPagePath` fills `{id}` with a function replacer, so a `$&` in an id is treated as text, not a replacement pattern.
- VAT rates are not configured here. `products` resolves them and `orders` only freezes the number. The shop's identity, currency and return address live in `shop`, and the operator's identity is `site`'s.
