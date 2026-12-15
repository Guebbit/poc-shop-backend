---
source: scenarios/flows/shop-history.ts
source_sha256: 624e03b2930f6b1c2968bf9570bc521fb31b48378d73594b4c03ba6635ea4a06
context_sha256: 49767d55f0de578fa65031e3039b77fba0e4bc92ed139347ef91962dcdd53d61
generated_at: 2026-12-14T10:04:40.341805+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/flows/shop-history.ts

## Purpose
Builds the `shop` scenario's order book by driving the running application over HTTP instead of inserting rows. Orders are placed at `POST /cart/checkout`, paid, shipped, and (where the story needs it) declined, refunded, canceled or deleted through the endpoints a person would use. As a result, the payments, stock movements, reservations, shipments, audit entries and analytics events behind the orders are produced by the real code. The flow runs once per process, and its result is kept in memory and replayed on every restore.

## Key elements
- `OLDEST_DAYS` (80): the age of the oldest order. It is kept inside `NODE_AUDIT_RETENTION_DAYS` (180) so the TTL-reaped audit trail doesn't lose the history of backdated orders.
- `FillerOrder` / `FILLER_ORDERS`: 13 small orders from seeded shoppers. Each is a customer key plus `[productIndex, quantity]` pairs. They exist for volume in the analytics and order-list screens.
- `CUSTOMER_ORDERS`: three large orders for the `customer` account. They mix named seed products with filler products.
- `CARTS`: baskets left unpurchased for `marcus`, `harper` and `isla`. They are filled last, through `POST /cart/items`, because a checkout empties the cart it came from. The shop owner never gets one.
- `DOG_FOOD(quantity)`: a helper that builds a single dog-food `Line[]`.
- `TWO_LINES_FILLER_INDEX` (126): the filler product bought beside dog food in `order.deliveredTwoLines`.
- `plannedDemand()`: totals every quantity the flows will buy. The named rows are deliberately overstated (50 dog food, 15 beds, and 2 units each of fillers 121–125). It also counts the filler line of `order.deliveredTwoLines`.
- `openEveryShelf(owner)`: receives stock through `POST /inventory/levels/{productId}/receive`. Each receipt is the catalogue's opening stock plus planned demand. The out-of-stock scratch-post product is skipped.
- `signInCustomerBase(baseUrl)`: signs in all seeded customers concurrently, because argon2id logins are slow. It returns a `Map` of callers by key.
- `driveCatalogEdits(owner)`: patches the dog food price to `'71.00'`, then runs every edit from `historyEdits()`.
- `banOneCustomer(owner)`: `POST /users/{marcus}/deactivate`.
- `signOutEveryone(callers)`: `DELETE /account/sessions` for each caller, so no phantom refresh tokens ship in the dataset.

The visible part of the file imports many lifecycle helpers from `./actions` (`checkout`, `checkoutAndPay`, `shipOrder`, `shipPart`, `holdOrder`, `cancelRemainder`, `deliverOrder`, `requestReturn`, `softDeleteOrder`, `hardDeleteProduct`, `recordOfflinePayment`, `replaceProductImage` and others). It also imports `backdateHistory`, `userModel` and `withdrawalPeriodDays`. The remaining orchestration is outside the visible portion.

## Relationships
- `scenarios/flows/actions.ts`: provides the HTTP-level helpers and the `Line` type that every flow is built from.
- `scenarios/flows/client.ts`: provides `signIn` and the `Caller` type used to make authenticated calls.
- `scenarios/flows/backdate.ts`: provides `backdateHistory`, imported here for the time-shifting of the history.
- `scenarios/products.ts` and `scenarios/product-ids.ts`: provide `SEED_PRODUCT_IDS`, `productFixtures`, `fillerProductId` and `openingStockFor`, which size shelves and choose products.
- `scenarios/users.ts`: provides `SEED_CUSTOMER_IDS` and `SEED_CUSTOMER_EMAILS` for the shopper roster.
- `scenarios/accounts.ts`: provides `seedCredentials`.
- `scenarios/module-fixtures.ts`: provides `historyEdits()`, so each module contributes its own audit-trail edit.
- `src/modules/orders/services/index.ts`: provides `withdrawalPeriodDays`.
- `src/modules/users/factories.ts`: provides `PLAIN_PASSWORD` for shopper logins.
- `src/modules/users/model.ts`: provides `userModel`.
- `scenarios/shop.scenario.ts`: the `shop` scenario that this flow builds the order book for.

## Notes
- Ordering matters. Carts are filled after all checkouts. Catalogue edits come after every order, so audit rows are not dated before the orders. The ban comes after everyone signs out, because a banned account's session stops working.
- Sign-ins are concurrent, but the story steps are sequential on purpose.
- Stock is sized so shelves end above their described opening figure. A shelf one unit short would make a checkout fail partway through a boot.
- Status changes use action endpoints (`POST …/deactivate`), not PUT or PATCH.
