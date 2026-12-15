---
source: tests/contract/ownership-shop.contract.test.ts
generated_at: 2026-12-14T15:18:39.316076+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/ownership-shop.contract.test.ts

## Purpose
The shop half of the ownership sweep. It checks that when customer B names customer A's notification, saved address, order, payment, refund, credit note, shipment, fulfillment order or return (in a URL, a body or a list filter), the API answers exactly as it does for an id that doesn't exist (404). It is a separate file so that test tiers without the shop never import shop modules. The completeness check, core families and shared vocabulary live in `ownership-contract.test.ts` and `@tests/ownership-sweep`. The id lists live in `@tests/owned-ids`.

## Key elements
- `SHOP_MODULES` / `mine(entries)`: restrict `OWNED_*` entries to the shop modules (addresses, cart, delivery, invoicing, notifications, orders, payments, returns, shop-tasks, stock-alerts, wishlist) that are deployed in this checkout (`isDeployed`).
- `paidDeliveredOrder`: builds A's order through the real flows. It creates the order, pays by card, settles outbox nudges, waits for the invoice, carries the order to `delivered`, refunds 5.00 as admin, and waits via `eventually` for a credit note to appear.
- `partlyShippedOrder`: builds a `processing` order with one product shipped through `deliveryService.shipFulfillmentOrder` and a remainder still waiting.
- `deliveredOrder`: builds an unpaid order carried to `delivered`, as a return needs.
- `seedShop` / `ShopWorld`: seeds everything A owns and returns the ids. A owns the order, notification, payment, refund, credit note, fulfillment order, shipment, return and address. The world also holds the attacker B and a third "shopper" customer who only checks out. The shopper keeps checkouts from hitting the per-account open-unpaid-order cap that B's own orders use up.
- `firstId`, `idOf`, `readAs`: small helpers that read ids and bodies over HTTP.
- `watching(world)`: reads A's notifications, order, payments, payment, return and addresses, plus the cart and orders of B and the shopper (and B's returns). It is used to check that no attack case changes them.
- `pathCase(key, victim, attacker, body?)`: builds an `OwnedCase` from an `OWNED_PATH` key like `GET /orders/:id`. It expects a 404 and swaps each `:param` for A's value when aiming at a foreign row, or for `MISSING_ID` for the control request.
- `shopPathCases(world)`: one `pathCase` per shop path entry. It covers notifications, address CRUD and default, and the orders routes (cancel, timeline, invoice, credit-notes, payments and more). The visible part stops partway through the orders routes.
- `created`, `found`, `one`, `list`: predicates and filter-value shapers (a 201 check, a non-empty `items` check, a value sent as-is or as a one-item list).

## Relationships
- `@tests/ownership-sweep` supplies `judge`, `OwnedCase` and `Verb`. `@tests/owned-ids` supplies the `OWNED_BODY`, `OWNED_FILTER`, `OWNED_LIST`, `OWNED_PATH` and `OWNED_WRITE` families. `@tests/list-sweep` supplies `judgeList`, `judgeWrite`, `reader` and `world`.
- The seeding code uses the factories of the products, orders, payments, invoicing, delivery and notifications modules (`src/modules/<module>/tests/factories.ts`), plus `@modules/users/tests/factories` for `createUser`. Attacks go only through HTTP routes.
- `src/modules/delivery/index.ts` (`deliveryService`) ships the fulfillment order directly. `fulfillmentOrdersOf` and `carryOrderTo` in `src/modules/delivery/tests/factories.ts` drive shipments and delivery.
- `src/kernel/outbox.ts` (`settleOutboxNudges`) flushes the outbox so the invoice and notifications exist before the test continues.
- `src/modules/notifications/services/index.ts` (`notificationsService`) and `@tests/notification-stream` (`sessionCookie`, `untilEvent`) are imported here for notification coverage.
- `setupTestDb()` and `@tests/contract` set up the contract-test environment.

## Notes
- A 422 from a write case would mean the ownership lookup was never reached, so write cases send a minimal valid body.
- The key's first word is cast to `Verb`, so `OWNED_PATH` keys must start with a verb.
- Seeded data depends on asynchronous flows (invoice, credit note), so the setup waits on them with `waitForInvoice` and `eventually`.
