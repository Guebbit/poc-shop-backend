---
source: src/modules/stock-alerts/tests/integration/stock-alerts.test.ts
source_sha256: 9302d54a2a4a6b71c7a051cf68dd9e5571cfba14bd076abb2c21fb57c02838f5
context_sha256: d1053081c446070abd5707f8c08f4e32e9e730f5fd1fc8b8e3273b158d19052c
generated_at: 2026-12-15T06:31:34.101819+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/tests/integration/stock-alerts.test.ts

## Purpose
Integration tests for back-in-stock requests, run over HTTP against the real module wiring (`registerModules(enabledModules)`, so the wiring in `module.ts` is covered). They cover asking, the refusal unless the product is out of stock, cancelling and listing, and the sweep that answers a waiting request with one mail and deletes the request. The module doc links to `docs/modules/stock-alerts.md#the-sweep`.

## Key elements
- **`jest.mock('@infrastructure/adapters/mailer')`**: replaces `enqueueEmail` with `mockEnqueueEmail`. Cases assert which mail was enqueued.
- **`setupTestDb()`**: sets up the test database. `beforeEach` calls `resetDomainEvents()` and `registerModules(enabledModules)`. `afterEach` calls `jest.clearAllMocks()`.
- **Helpers**:
  - `soldOut()` creates a product with `onHand: 0` and returns its id.
  - `shopper()` calls `authenticateAsRole('customer')`.
  - `ask(bearer, productId)` posts to `/stock-alerts`.
  - `sentEvents()` returns the payloads of `stock_alert.sent` rows in the outbox.
  - `DAY_MS` is one day in milliseconds.
- **`POST /stock-alerts`**:
  - Asking twice for the same product is idempotent (200 both times, one row).
  - Cap: with `NODE_STOCK_ALERTS_MAX=2`, a new product past the cap gets a 409 `STOCK_ALERT_LIMIT_REACHED` and nothing is written. Re-asking for a product already held still returns 200 at the cap.
  - A product that can be ordered now gets a 409 `STOCK_ALERT_PRODUCT_BUYABLE`. The cases are shelf units, an open backorder, and a preorder with allowance left.
  - A missing, hidden (`active: false`) or soft-deleted product gets a 404.
- **`DELETE /stock-alerts/:productId` and `GET /stock-alerts`**:
  - Cancelling your own request returns 200, and cancelling it again returns 404.
  - Listing returns only the caller's requests, newest first.
- **Sweep after a restock** (`inventoryService.receive` then `stockAlertService.sweepBuyable()`):
  - A waiting request produces exactly one mail (template `stock-alerts.back-in-stock`), one `stock_alert.sent` event, and no request left. A second receive and sweep does nothing more.
  - The mail's `linkUrl` honors the `NODE_FRONTEND_LINK_PRODUCT` override (`shop/item-{id}`).
  - A locked (soft-deleted, pending purge) account gets no mail, and its request is removed.
  - An unverified account gets the event but no mail.
  - The test "mails an account that verified between asking and the restock" begins at the end of the visible content, and its body is not shown.

## Relationships
- `@infrastructure/adapters/mailer`: mocked; `enqueueEmail` calls are asserted.
- `@kernel/registry` and `src/modules.ts`: `registerModules(enabledModules)` wires the real modules.
- `@kernel/events`: `resetDomainEvents` runs between tests. `emitDomainEvent` is imported.
- `@kernel/outbox`: `outboxEventModel` is queried for `STOCK_ALERT_SENT` rows. `settleOutboxNudges` is imported.
- `../../service`, `../../model` and `../../events`: the subject under test (`stockAlertService`, `stockAlertModel`, `STOCK_ALERT_SENT`).
- `@modules/inventory` (`src/modules/inventory/index.ts`): `inventoryService` is used to set up stock states, via `setBackorderLimit` and `receive`.
- `@modules/products` and `products/tests/factories`: `createProduct` builds fixtures. `PRODUCT_DELETED`, `productService`, `readProduct` and `saveProduct` are imported. `PRODUCT_DELETED` and `productService` are not used in the visible part.
- `@infrastructure/runtime/database`: `withTransaction` is imported but not used in the visible part.
- `@modules/users`: `userRepository` is used to mark an account as deleted.

## Notes
- Environment-dependent behavior (cap, frontend link) is tested with `withEnvironmentOverrides` from `@tests/environment`.
- Locked and unverified accounts are handled differently. A locked account gets no mail and no event. An unverified account gets the event but no mail. Both have their request deleted.
- `userRepository` is imported from `@modules/users/tests/factories`. The graph lists `src/modules/users/repository.ts` as a neighbor.
