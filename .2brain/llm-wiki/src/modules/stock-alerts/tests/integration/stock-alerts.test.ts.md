---
source: src/modules/stock-alerts/tests/integration/stock-alerts.test.ts
generated_at: 2026-12-14T14:20:44.213238+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/tests/integration/stock-alerts.test.ts

## Purpose

Integration test suite for the stock-alerts module's back-in-stock requests. It drives the HTTP API (`POST /stock-alerts`, `DELETE /stock-alerts/:productId`, `GET /stock-alerts`) and the service-level sweep that answers waiting requests after a restock. The real modules are registered via `registerModules(enabledModules)`, so the wiring in `module.ts` is part of what is tested. Only the mailer is mocked.

## Key elements

- **`mockEnqueueEmail`**: `jest.mock` replacement for `enqueueEmail` from the mailer adapter. Cases assert which mail was enqueued, such as the `'stock-alerts.back-in-stock'` template and its `linkUrl` data.
- **`setupTestDb()` and `beforeEach`**: set up the test database, call `resetDomainEvents()`, and register the enabled modules. `afterEach` calls `jest.clearAllMocks()`.
- **Helpers**:
  - `soldOut()` creates a product with `onHand: 0` and returns its id.
  - `shopper()` is `authenticateAsRole('customer')`.
  - `sentEvents()` reads the payloads of `STOCK_ALERT_SENT` rows from `outboxEventModel`.
  - `ask(bearer, productId)` posts a request.
- **`describe('POST /stock-alerts')`**:
  - Asking twice for the same product is idempotent: it returns 200 both times and leaves one stored request.
  - The cap, set by `NODE_STOCK_ALERTS_MAX`, gives a 409 `STOCK_ALERT_LIMIT_REACHED` for a new product past the cap. Re-asking for a product already held still returns 200.
  - A 409 `STOCK_ALERT_PRODUCT_BUYABLE` is returned while the product can be ordered. The cases cover shelf units, an open backorder, and a preorder with allowance left.
  - A 404 is returned for a missing, hidden (`active: false`), or soft-deleted product. Nothing is written in any of these cases.
- **`describe('DELETE ... and GET ...')`**: cancelling your own request returns 200, and cancelling again returns 404. The list contains only the caller's own requests, newest first.
- **`describe('the sweep after a restock')`**: restocks via `inventoryService.receive` and then calls `stockAlertService.sweepBuyable()`. Cases visible:
  - A waiting request gets exactly one mail and one `stock_alert.sent` event, and the request is deleted. A second restock and sweep does nothing more.
  - The mail link uses `NODE_FRONTEND_LINK_PRODUCT` (e.g. `shop/item-{id}`).
  - A locked (soft-deleted) account's request is deleted with no mail.
  - An unverified account's request gets the event but no mail.
  - Another case, about an account that verified between asking and the restock, begins in the visible content.

## Relationships

- **`@kernel/registry`, `src/modules.ts`**: `registerModules(enabledModules)` wires up the real modules.
- **`@kernel/events`**: `resetDomainEvents` clears handlers between tests. `emitDomainEvent` is imported alongside it.
- **`@kernel/outbox`**: `outboxEventModel` is queried for sent events. `settleOutboxNudges` is imported.
- **`../../service`, `../../model`, `../../events`**: the code under test (`stockAlertService`, `stockAlertModel`, `STOCK_ALERT_SENT`).
- **`@modules/inventory`** (`src/modules/inventory/index.ts`, `services/index.ts`): `inventoryService` is used to set up restocks (`receive`) and backorder or preorder states (`setBackorderLimit`).
- **`@modules/products`, `products/tests/factories`**: `createProduct` builds fixtures. `PRODUCT_DELETED`, `productService`, `readProduct`, and `saveProduct` are also imported.
- **`@infrastructure/adapters/mailer`**: mocked.
- **`@infrastructure/runtime/database`**: `withTransaction` is imported.
- **`@modules/users`** (`users/repository.ts`): `userRepository` is used to mark an account as deleted or locked.
- **`@tests/*`**: shared helpers for the test DB, HTTP, authentication, caller context, and environment overrides.

## Notes

- Several imports (`emitDomainEvent`, `settleOutboxNudges`, `withTransaction`, `PRODUCT_DELETED`, `productService`, `readProduct`, `saveProduct`, `Types`) are not used in the visible portion. They are presumably used in later cases.
- Environment-dependent cases (cap, frontend link) use `withEnvironmentOverrides` rather than mutating `process.env` directly.
- Test descriptions refer to the doc `docs/modules/stock-alerts.md#the-sweep`.
