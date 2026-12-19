---
source: src/modules/orders/config.ts
source_sha256: f6993169f0ab3428e2ee77f90e2451ade8974bb0567c3e8c0ed61378a29b01c5
context_sha256: 49b0955375dfe24626a6e794d2eb2edcd972ff2d684fffd4b3ba340bb771ae04
generated_at: 2026-12-19T11:40:20.546432+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/config.ts

## Purpose
Defines the orders module's configuration: the order rules (withdrawal window, PII and event-text retention, admin line caps, export size, purchase-hold thresholds) and the module's two links into the paired frontend (order page and contact page). Every value is read per call through getter functions rather than captured at import, so tests can vary them per case. A deployment changes a value with a restart.

## Key elements
- `ordersConfig`: the `defineConfig` instance named `'orders'`. Its `check` is `requireOperator('the orders module')`, so the operator identity from `site` is required at boot. Its `shape` declares these `NODE_*` settings:
  - `NODE_ADMIN_ORDER_MAX_LINES` (default 100)
  - `NODE_ADMIN_ORDER_MAX_LINE_QUANTITY` (default 99,999)
  - `NODE_WITHDRAWAL_PERIOD_DAYS` (default 30, min 21)
  - `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE` (default 0)
  - `NODE_ORDER_PII_DAYS_UNDELIVERED` (default 540)
  - `NODE_ORDER_EVENT_TEXT_RETENTION_DAYS` (default 1095)
  - `NODE_ORDER_EXPORT_MAX_ROWS` (default 20,000)
  - `NODE_PURCHASE_HOLD_CANCEL_COUNT` (default 3, min 2)
  - `NODE_PURCHASE_HOLD_WINDOW_DAYS` (default 7)
  - `NODE_FRONTEND_LINK_ORDER` and `NODE_FRONTEND_LINK_CONTACT` (text templates, defaulting to rows from `ownLinkRows`)
- `maxAdminOrderLines()` and `maxAdminOrderLineQuantity()`: the configured caps, clamped with `Math.min` to the API contract's ceilings (`createOrderBodyItemsMax` and `createOrderBodyItemsItemQuantityMax`).
- `withdrawalPeriodDays()`: the consumer withdrawal window in days.
- `orderPiiDaysAfterGuarantee()`: days a delivered order keeps the buyer after its legal-guarantee window (`conformityUntil`).
- `orderPiiDaysUndelivered()`: days a paid but undelivered order keeps the buyer, counted from `paidAt`.
- `orderEventTextRetentionDays()`: days a timeline row keeps staff-written free text, counted from the row's own instant.
- `orderExportMaxRows()`: the cap on rows in one CSV export. Over it, the export answers 422.
- `orderPagePath(id)`: fills the order link template's `{id}` with the URL-encoded id and returns a bare path.
- `orderFrontendLink({ locale, id })`: the full frontend link for an order, built with `frontendLink` over `orderPagePath`.
- `purchaseHoldCancelCount()` and `purchaseHoldWindowDays()`: the cancellation count and the window in days that trigger a purchase hold.
- `contactFrontendLink(locale)`: the frontend contact-page link, used for the purchase-hold mail.

## Relationships
- **`src/infrastructure/config/define.ts` and `fields.ts`**: supply `defineConfig`, `int` and `text`, which build the config.
- **`src/infrastructure/http/frontend-link.ts`**: supplies `ownLinkRows`, `linkTemplate` and `frontendLink`. This module owns the order link because that infrastructure file doesn't know `orders` exists.
- **`src/infrastructure/config/shared-rules/frontend-links.ts`**: a graph neighbor of this file. The content doesn't show how the two interact.
- **Consumers in `orders`**: the other neighbors (`emails.ts`, `module.ts`, and `services/` files such as `crud`, `export`, `override`, `retention`, `purchase-hold` and `purchase-hold-records`) are presumably the callers of these getters. The file doesn't show which getter each one uses.
- **Other neighbors**: `src/modules/delivery/services/notify.ts` and `scenarios/flows/shop-history.ts` also appear as graph neighbors. The file doesn't show how they relate to it.

## Notes
- The minimums are deliberate. The withdrawal period is at least 21 days, against a legal floor of 14 (Consumer Rights Directive Art. 9), so weekend or holiday roll-over can't matter. The purchase-hold cancel count is at least 2, because one cancellation is an ordinary change of mind.
- The admin line and quantity settings cannot exceed the API contract's ceilings. A higher configured value has no effect, since the schema refuses first.
- `orderPagePath` uses a function replacer in `replaceAll`, so a `$&` in an id is treated as literal text.
- The order link's default template is the paired frontend's own route. The contact link is pre-filled for an account question, as the route for asking a person about a purchase hold (GDPR Art. 22(3)).
- VAT rates are not configured here. `products` resolves them, and `orders` only freezes the number. The shop's identity, currency and return address live in `shop`, and the operator's identity lives in `site`.
- Event-text retention has its own clock. The order's clock starts only at erasure or inactivity, so a live customer's text would otherwise never be removed.
