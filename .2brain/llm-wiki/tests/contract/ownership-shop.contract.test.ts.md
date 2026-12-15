---
source: tests/contract/ownership-shop.contract.test.ts
source_sha256: 5e38d7a0bbc1a22fd0199cc85d644f0e1c009529966eeff04004ebdde480b012
context_sha256: 8061f65cf287384e2d1a34abd45ce0c15c7a42055b26a9371e6d4325c1bfa314
generated_at: 2026-12-15T06:36:43.632688+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/ownership-shop.contract.test.ts

## Purpose
The shop half of the ownership sweep. It checks that customer B, acting over HTTP, cannot reach customer A's notification, saved address, order, payment, refund, credit note, shipment, fulfillment order or return. This applies whether the id is in the URL, the body or a list filter. Every such attempt must answer exactly as an id that doesn't exist does (404). It is a separate file because tiers without the shop have no test that imports a shop module, and this one does. The completeness check, the core families and the shared vocabulary live in `ownership-contract.test.ts` and `@tests/ownership-sweep`.

## Key elements
- `SHOP_MODULES` – the set of module names whose routes this file sweeps (addresses, cart, delivery, invoicing, notifications, orders, payments, returns, shop-tasks, stock-alerts, wishlist).
- `mine(entries)` – filters `OwnedId` entries (`OWNED_PATH`, `OWNED_BODY`, `OWNED_FILTER`, `OWNED_LIST`, `OWNED_WRITE`) to the shop modules that `isDeployed` in this checkout, returning their keys.
- `paidDeliveredOrder`, `partlyShippedOrder`, `deliveredOrder` – build A's orders through real flows. The first is paid, invoiced, delivered and partly refunded, and waits for a credit note. The second is partly shipped through `deliveryService.shipFulfillmentOrder`. The third reaches `delivered` unpaid, as a return requires.
- `seedShop()` – builds the world: victim A (`authenticateAs('user')`), attacker B (`authenticateAsRole('customer')`), and a third "shopper" customer used only for checkouts. It creates A's order, notification, payment, refund, credit note, fulfillment order, shipment, return and address. It returns all their ids. `ShopWorld` is its return type.
- `watching(world)` – returns a function that reads A's rows plus B's and the shopper's own cart, orders and returns. This lets a case verify nothing was changed.
- `pathCase(key, victim, attacker, body?)` – builds an `OwnedCase` from an `OWNED_PATH` key like `"PUT /account/addresses/:addressId"`. The verb is the key's first word. Each `:param` takes A's value when foreign, or `MISSING_ID` otherwise. The expected answer is `NOT_FOUND` (404).
- `shopPathCases(world)` – lists the path cases for notifications, addresses, orders, credit notes and so on. Writes carry minimal valid bodies, so a 422 would mean the lookup was never reached.
- Small helpers: `idOf`, `firstId`, `readAs`, `created`, `found`, `one`, `list` (the last two shape filter values).

## Relationships
- **Test factories**: A's world is built with the factories at `src/modules/products/tests/factories.ts`, `src/modules/orders/tests/factories.ts`, `src/modules/payments/tests/factories.ts`, `src/modules/invoicing/tests/factories.ts` (`waitForInvoice`), `src/modules/notifications/tests/factories.ts` and `src/modules/delivery/tests/factories.ts` (`carryOrderTo`, `fulfillmentOrdersOf`). Only setup uses them. The attacks themselves go through routes only.
- **`src/modules/delivery/index.ts`** (`deliveryService`): used to ship part of an order.
- **`src/kernel/outbox.ts`**: `settleOutboxNudges` is called after payment, before waiting for the invoice.
- **`src/modules/notifications/services/index.ts`**: imported here as `notificationsService`.
- **`@tests/*` shared helpers**: `owned-ids`, `ownership-sweep` (`judge`, `OwnedCase`, `Verb`), `list-sweep` (`judgeList`, `judgeWrite`, `reader`, `world`), `http`, `callers`, `eventually`, `paths`, `ids`, `notification-stream`, `checkout-as` and `setup-test-db`.

## Notes
- Besides path, body and filter cases, the file also covers lists and id-less writes (`OWNED_LIST`, `OWNED_WRITE`). B's rows, seeded through the modules' spec-world entries, must never appear in A's list.
- The third "shopper" account exists because each successful checkout leaves an unpaid order, and an account may only hold a few (`NODE_MAX_OPEN_UNPAID_ORDERS_PER_ACCOUNT`). B's own orders use that allowance up.
- `mine` skips modules that aren't deployed, so the file adapts to a checkout that lacks some modules.
