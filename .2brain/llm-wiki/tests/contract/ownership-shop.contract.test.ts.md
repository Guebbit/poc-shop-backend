---
source: tests/contract/ownership-shop.contract.test.ts
generated_at: 2026-12-19T12:30:39.361932+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/ownership-shop.contract.test.ts

## Purpose
This is the shop half of the ownership sweep. It checks that one customer can't reach another customer's notification, saved address, order, payment, refund, credit note, shipment, fulfillment order or return. That holds whether the id comes in the URL, the body or a list filter. The response must be the same 404 an id that doesn't exist gets. It is a separate file because a tier without the shop has no test that imports a shop module, and this file does. The completeness check, the core families and the shared vocabulary live in `ownership-contract.test.ts` and `@tests/ownership-sweep`. The id lists live in `@tests/owned-ids`.

## Key elements
- `SHOP_MODULES` / `mine(entries)`: restricts `OWNED_*` entries to shop modules (addresses, cart, delivery, invoicing, notifications, orders, payments, returns, shop-tasks, stock-alerts, wishlist). It also drops modules not deployed in this checkout, using `isDeployed`.
- `Customer`, `NOT_FOUND`, `idOf`: a logged-in customer type, the expected `{ status: 404 }` answer, and a helper that reads an `id` from a response body.
- `paidDeliveredOrder(customer)`: builds an order through the real doors. It creates the order, pays by card, settles outbox nudges, waits for the invoice, carries the order to `delivered`, partly refunds it (5.00), then waits until a credit note is listed.
- `partlyShippedOrder(customer)`: builds a `processing` order whose first product shipped through `deliveryService.shipFulfillmentOrder`. It returns the order and fulfillment order ids.
- `deliveredOrder(customer)`: builds an unpaid order carried to `delivered`, which a return needs.
- `firstId(path, bearer)`: reads the first `items` row id of a list route.
- `seedShop()`: builds customer A's world (victim), the attacker B, and a third `shopper`. The shopper only checks out, so B's own unpaid orders don't use up the open-unpaid-order limit (`NODE_MAX_OPEN_UNPAID_ORDERS_PER_ACCOUNT`). A's world has a paid delivered order, notification, payment, refund, credit note, fulfillment order, shipment, return and address. The ids come from API calls or factories. `ShopWorld` is the resulting type.
- `readAs(path, bearer)` and `watching(world)`: snapshot A's rows and the cart, orders and returns of B and the shopper. This lets a case show that an attack changed nothing.
- `pathCase(key, victim, attacker, body?)`: builds an `OwnedCase` from an `OWNED_PATH` key such as `"GET /orders/:id"`. The verb is the key's first word. Each `:param` gets A's value for a foreign attempt, or `MISSING_ID` for the control. The expected answer is 404.
- `created`, `found`, `one`, `list`: small predicates and filter-value shapers (a value sent as it is, or wrapped in a one-item list).
- `shopPathCases(world)`: one path case per shop `OWNED_PATH` entry, covering notifications, the address book (GET/PUT/PATCH/DELETE/default) and orders (cancel, timeline, invoice, credit notes). The rest of the list is cut off in the supplied content.

## Relationships
- Uses the `tests/factories.ts` files of the orders, products, payments, invoicing, delivery and notifications modules to build A's world: orders and products (`createOrder`, `createProduct`), payments (`payByCard`, `refundOrderPayment`), invoicing (`waitForInvoice`), delivery (`carryOrderTo`, `fulfillmentOrdersOf`) and notifications (`createNotification`). Tax rules (`seedStartingRates`) and users (`createUser`) come from their own modules' factories.
- Imports `deliveryService` from `@modules/delivery` to ship a fulfillment order directly. It imports `notificationsService` from `@modules/notifications/services`.
- Imports `settleOutboxNudges` from `@kernel/outbox` so the post-payment events (the invoice) have run before the order is carried on.
- Depends on the shared test harness: `@tests/ownership-sweep` (`judge`, `OwnedCase`, `Verb`), `@tests/list-sweep` (`judgeList`, `judgeWrite`, `reader`, `world`, `ListCase`, `WriteCase`), `@tests/owned-ids` (`OWNED_BODY`, `OWNED_FILTER`, `OWNED_LIST`, `OWNED_PATH`, `OWNED_WRITE`), `@tests/http`, `@tests/callers`, `@tests/eventually`, `@tests/notification-stream` and `@tests/checkout-as`.
- The attacks go over HTTP only. The factories and services are used just to build the victim's state.

## Notes
- It also covers the lists and writes that carry no id (`OWNED_LIST`, `OWNED_WRITE`). B's rows, seeded through the modules' spec-world entries, must never show in A's list.
- `pathCase` writes carry a minimal valid body. A 422 would mean the ownership lookup was never reached.
- `setupTestDb()` runs in this file, and `seedStartingRates` runs before each test.
