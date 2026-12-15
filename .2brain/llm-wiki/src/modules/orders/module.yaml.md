---
source: src/modules/orders/module.yaml
source_sha256: 62f1f43b2db52adbefdf59cf47e9084500ddc4d2f8c0cf8269e585ea3efad839
context_sha256: 4266bfa4ff2ebbb2efc0d89757c425e998fb00586efd76d2324ef5f5fb496fa0
generated_at: 2026-12-14T13:22:13.182703+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/module.yaml

## Purpose
Declarative manifest for the `orders` module. It describes what a checkout produces (status machine, totals, invoice link), classifies the module, lists the modules it depends on, and declares its rate limits and scheduled jobs.

## Key elements
- **Metadata**: `summary`, `subdomain: core`, `tags: [tier:shop]`.
- **`dependsOn`**: `account` (the Terms version an order freezes), `inventory` (holds, commits, ships and releases units), `products` (a line copies the catalogue row's fields at purchase time), `shop` (the currency a total is frozen in, and the seller on emails), `site` (operator identity, the seller on emails), `users` (buyer locale for emails, the account a hold is placed on, and the erase hook run by hard delete).
- **`rateLimits`**:
  - `ordersExport`: "Order CSV exports", namespace `orders-export`, env var `NODE_ORDER_EXPORT_RATE_LIMIT_MAX`, default max 10. It covers `GET /orders/export` and is keyed on the account.
  - `ordersNote`: "Order staff notes", namespace `orders-note`, env var `NODE_ORDER_NOTE_RATE_LIMIT_MAX`, default max 30. It covers `POST /orders/{id}/timeline/notes` and is keyed on the account.
  - Both use `windowMs: shared` and `audited: true`.
- **`jobs`**:
  - `reapOrders` (`reap:orders`, `10 2 * * *`): anonymizes an order's remaining PII once its retention window has passed. It also unsets a timeline row's staff text once that row's own window has passed.
  - `reapPurchaseHolds` (`reap:purchase-holds`, `12 2 * * *`): reduces each expired purchase hold to the date that restarts the count of cancellations. It drops the hold's note and who set it.

## Relationships
- `src/modules/orders/module.ts` is the module's code-side counterpart. This file declares the metadata, dependencies, limits and jobs for it. The YAML doesn't say how `module.ts` consumes them.

## Notes
- Export and note limits are keyed on the account, not the address. An address key would let one signed-in manager behind a shared address starve other callers. The export route's step-up already makes the caller a person.
- The note cap sits well above a person logging calls and well below a script filling a customer's file. Each note is a row that outlives the window and goes into the buyer's data export.
- The two reapers run nightly, 2 minutes apart. An expired hold is already ignored by every reader, so `reap:purchase-holds` only trims what is kept. It is idempotent, since a reduced row has no hold left to match.
