---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/modules/inventory/
files: 71
updated: 2026-12-19T12:55:22.336565+00:00
---

# src/modules/inventory/

## Purpose

The inventory module is the only writer of stock in the application. It owns the stock counters (`onHand`, `reserved`, `backordered`), the reservation (hold) lifecycle for orders, and the stock-movement ledger behind them. Stock counters only change together with a ledger row, and every change goes through `applyTransition`. The module also serves the staff-facing stock endpoints and the public availability reads.

## Key parts

- **Module declaration**
  - `module.ts` is the kernel manifest. It mounts routes, jobs, config, locales and observability figures. It also subscribes to domain events from `products` and from inventory itself.
  - `module.yaml` holds the metadata, dependencies and the scheduled stale-hold job.
  - `index.ts` is the public barrel, the only surface sibling modules may import. It leaves out the repositories, the models and the counter primitives. Siblings request a transition by name and get a boolean back.
- **Data layer**
  - `model.ts` defines three Mongoose collections: stock level, stock-movement ledger, and reservation.
  - `repository.ts` wraps them and applies every stock write as a conditional update.
- **Domain rules** (`domain/`)
  - `transitions.ts` is the single place that maps a stock-movement reason and quantity to counter changes.
  - `hold-lines.ts` does the arithmetic for removing or adding hold lines.
  - Both are pure, with no database access.
- **Services** (`services/`)
  - `index.ts` exposes everything as `inventoryService`.
  - `reserve.ts` takes an all-or-nothing hold for an order.
  - `holds.ts` handles commit, ship, release, extend and the availability-cache refresh.
  - `allocate.ts` gives newly received stock to paid preorders, oldest payment first.
  - `admin.ts` covers receipts, stocktake adjustments and backorder limits, all audited.
  - `levels.ts` serves the stock board, the preorder board and the ledger reads.
  - `availability.ts` serves shopper-facing availability, with a Redis cache that has a 60-second TTL.
  - `orphan-counter.ts` holds the counter behind the `PaidOrderWithoutHold` alert.
- **HTTP layer**
  - `routes.ts` defines staff-only routes under `/inventory`. Permissions are split: `manager` can read levels, and `warehouse` moves stock.
  - `availability-routes.ts` is mounted at `/products` for public availability reads.
  - `controllers/` has one thin controller per endpoint: levels, preorders, movements, receive, adjust, patch and sweep. It also has product availability controllers.
  - `presenter.ts` turns counters into the `InventoryLevel` and `PreorderLevel` wire shapes. It takes product facts as inputs and never reaches into another module.
- **Declarative contracts and config**
  - `openapi.yaml` is the admin API contract.
  - `asyncapi.domain-events.yaml` declares the events the module emits. `events.ts` holds the matching name constants.
  - `authorization.yaml` and `authorization-roles.yaml` define permissions and role grants. `npm run regenerate` merges the role grants into shared generated files.
  - `audit.ts` registers the module's five audit actions through module augmentation.
  - `config.ts` has the reservation hold time and the low-stock mark, read on each call.
- **Operations**
  - `jobs.ts` declares the reservation sweep job. The work itself lives in the sweep service.
  - `metrics.ts` registers scrape-time Prometheus gauges.
  - `alerts.yaml` and `alerts.test.yaml` hold the alert rules and their promtool tests. `npm run regenerate` joins them into the shared files under `docker/observability/`.

## How it connects

- **`src/modules/products`**: the product record holds no stock, so inventory owns it. Inventory subscribes to product events, and `levels.ts` has helpers that create and erase a product's level row. Product titles and release dates come from `products`, and the services pass them to the presenter as plain facts. What a customer may buy is `availableStock` in `@modules/products`, not this module's rules.
- **`src/modules/cart`, `orders`, `payments`, `delivery`, `returns`**: these are the callers that drive hold transitions (reserve, commit, release, expire, ship, restock) through the public barrel. They audit those transitions themselves. `availability-routes.ts` follows the pattern of `payments/order-routes.ts`. `orphan-counter.ts` is kept apart from `cart/metrics.ts` so its database-querying gauges don't load wherever the holds are imported.
- **`src/infrastructure`**: the shared metrics registry, the app-wide audit types and the kernel registry, which the manifest declares itself to.
- **Shared files**: several files here are fragments that `npm run regenerate` joins into shared files, covering alert rules, alert tests, authorization roles and the AsyncAPI domain-events contract.

## Where to start

- `index.ts`: shows exactly what the rest of the app is allowed to use, and what is kept internal.
- `services/index.ts` and `domain/transitions.ts`: the first states the rule that every counter change goes through `applyTransition` with a ledger row. The second defines what each transition does to the counters.

## Connected modules
```mermaid
flowchart LR
    m_src_modules_inventory["src/modules/inventory/"]
    m_scenarios["scenarios/<br/>58 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_src_modules["src/modules/<br/>301 files"]
    m_src_modules_cart["src/modules/cart/<br/>83 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_src_modules_invoicing["src/modules/invoicing/<br/>60 files"]
    m_src_modules_orders["src/modules/orders/<br/>160 files"]
    m_src_modules_payments["src/modules/payments/<br/>129 files"]
    m_src_modules_products["src/modules/products/<br/>79 files"]
    m_src_modules_returns["src/modules/returns/<br/>94 files"]
    m_src_modules_inventory --- m_scenarios
    m_src_modules_inventory --- m_src
    m_src_modules_inventory --- m_src_infrastructure
    m_src_modules_inventory --- m_src_modules
    m_src_modules_inventory --- m_src_modules_cart
    m_src_modules_inventory --- m_src_modules_delivery
    m_src_modules_inventory --- m_src_modules_invoicing
    m_src_modules_inventory --- m_src_modules_orders
    m_src_modules_inventory --- m_src_modules_payments
    m_src_modules_inventory --- m_src_modules_products
    m_src_modules_inventory --- m_src_modules_returns
    style m_src_modules_inventory stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_scenarios|scenarios/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules|src/modules/]] · [[target-repo_src_modules_cart|src/modules/cart/]] · [[target-repo_src_modules_delivery|src/modules/delivery/]] · [[target-repo_src_modules_invoicing|src/modules/invoicing/]] · [[target-repo_src_modules_orders|src/modules/orders/]] · [[target-repo_src_modules_payments|src/modules/payments/]] · [[target-repo_src_modules_products|src/modules/products/]] · [[target-repo_src_modules_returns|src/modules/returns/]]

## Files
- `src/modules/inventory/alerts.test.yaml` — Prometheus alert-rule unit tests (promtool format) for the inventory module's rules in `src/modules/inventory/alerts.yaml`. It holds test cases only. Per its header comment, `npm run regenerate` joins it into `docker/observability/prometheus.alert-rules.test.yaml`, and `rule_files` and the evaluation interval come from that root file.
- `src/modules/inventory/alerts.yaml` — Defines Prometheus alert rules for the inventory module's stock holds. `npm run regenerate` joins this group into `docker/observability/prometheus.alert-rules.yaml`. The file holds rules only. The header and any other groups belong to the root file.
- `src/modules/inventory/asyncapi.domain-events.yaml` — An AsyncAPI fragment (not a full document) that declares the domain events the `inventory` module emits. Per its header comment, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only.
- `src/modules/inventory/audit.ts` — Declares the audit actions owned by the inventory module and registers them into the app-wide audit type system via module augmentation, rather than a shared enum (rationale is in `src/modules/account/audit.ts`). Only five actions live here: lifecycle transitions (reserve, commit, release, expire) are audited by their callers (checkout, payment, cancellation), which already leave a ledger row naming the order. The exception is `commitForOrder` finding no hold to claim, which is this module's own invariant failing, so it is audited here.
- `src/modules/inventory/authorization-roles.yaml` — Declares which authorization permissions each role holds from the inventory module. Its entries are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The authorization model is described in `docs/understand/authorization-model.md`.
- `src/modules/inventory/authorization.yaml` — Declares the inventory module's permission model: the custom action verbs, the individual permission rules (action + subject), and the named sets that bundle those rules. It is the source of truth for what can be authorized within inventory.
- `src/modules/inventory/availability-routes.ts` — Defines the Express router for the public product-availability reads. It is mounted at `/products` (the catalogue's URL, inventory's answer, following the pattern of `src/modules/payments/order-routes.ts`) so a storefront can check stock before anyone signs in.
- `src/modules/inventory/config.ts` — Declares the tunable stock settings for the inventory module (reservation hold time and low-stock mark) and exposes them through small accessor functions. Values are read per call rather than captured at import, so tests can vary them per case. The environment is fixed at process start, so a deployment changes them by restarting.
- `src/modules/inventory/controllers/get-inventory-level.ts` — Express controller for `GET /inventory/levels/:productId`. It returns one product's inventory counters and availability as an `InventoryLevel`.
- `src/modules/inventory/controllers/get-inventory-levels.ts` — Controller for `GET /inventory/levels`. It returns a page of the stock board, listing every counter and its availability with the scarcest first. It is built with the shared list-controller factory, so it only declares the entity name, the query schema, and the service call.
- `src/modules/inventory/controllers/get-preorder-levels.ts` — Defines the HTTP controller for `GET /inventory/preorders`. It returns a page of the preorder board: each product's allowance, what is outstanding against it, and how that outstanding amount splits between paid and unpaid orders. The file is a thin declaration. It wires a query schema and a service call into a generic list-controller factory.
- `src/modules/inventory/controllers/get-product-availability.ts` — Express controller for `GET /products/:id/availability`. It returns one product's availability, as visible to the requesting caller, by delegating to the availability service and wrapping the result in the standard success response.
- `src/modules/inventory/controllers/get-stock-movements.ts` — Controller for `GET /inventory/movements`. It returns a page of the stock ledger, newest first, narrowed by the `productId` and `reason` query parameters. It does this by configuring the shared list-controller factory with this endpoint's schema and service call.
- `src/modules/inventory/controllers/list-product-availability.ts` — Express controller for `GET /products/availability?id=a&id=b`. It returns the availability of many products in one call, "as the caller may see it". It validates the query, delegates to the availability service, and sends the result or an error.
- `src/modules/inventory/controllers/patch-inventory-level.ts` — Express controller for `PATCH /inventory/levels/:productId`. It edits a product's stock level. The only editable field is the backorder (preorder) limit, which is audited because it caps what the shop can promise buyers.
- `src/modules/inventory/controllers/post-adjustment.ts` — Express controller for `POST /inventory/levels/:productId/adjust`, a stocktake correction. It is described as the module's audited endpoint: the resulting row records the admin, the signed delta and the typed reason, since an unexplained stock correction looks like shrinkage.
- `src/modules/inventory/controllers/post-receipt.ts` — Express controller for `POST /inventory/levels/:productId/receive`. It records units arriving from a supplier. The header notes this is audited: a receipt is one of only two ways units can enter the shop, and the row records which admin added how many.
- `src/modules/inventory/controllers/post-reservations-sweep.ts` — Express controller for `POST /inventory/reservations/sweep`, an on-demand way to trigger the reservation expiry sweep. The recurring schedule is `npm run job sweep:reservations` (via `docker/crontab`), which never goes through this route. The endpoint exists for operators or platform schedulers that prefer HTTP.
- `src/modules/inventory/domain/hold-lines.ts` — Pure arithmetic for changing the lines of an inventory hold: removing lines (partial shipment or remainder cancel) and adding lines (topping a hold up). It has no database access, so the logic can be unit tested in isolation.
- `src/modules/inventory/domain/index.ts` — Barrel file for the inventory module's domain layer. It re-exports the layer's pure rules, which are free of Express, Mongoose and every tier, so the rest of the module can import them from one place. The doc comment says the domain layer holds rules testable without a database, above all the reason→delta table. It says the conditional writes that enforce those rules, the ledger row and the HTTP envelopes belong elsewhere.
- `src/modules/inventory/domain/transitions.ts` — Pure inventory rules: given a stock-movement reason and a quantity, it says how the three stock-level counters (`onHand`, `reserved`, `backordered`) change. It has no status codes, i18n, or database access. It is the single place that defines what each transition does. What a customer may actually buy is explicitly out of scope (that is `availableStock` in `@modules/products`).
- `src/modules/inventory/events.ts` — Declares the domain event names the inventory module emits, as constants. Each is typed with `satisfies DomainEventName`, so emitters and listeners share one spelling instead of separate string literals. Payloads and listeners are described in `./asyncapi.domain-events.yaml`, not in this file.
- `src/modules/inventory/index.ts` — Public barrel for the inventory module. It is the only surface sibling modules may import. It deliberately leaves out the repositories, both models and all counter primitives, so callers can't manipulate stock counters directly. A sibling asks for a transition by name and gets a boolean back. How that transition affects counters stays internal to the module.
- `src/modules/inventory/jobs.ts` — Declares the scheduled jobs owned by the `inventory` module. Currently this is a single job: the stale-hold drain, which sweeps reservations. The file only declares the job. The work itself lives in the sweep service.
- `src/modules/inventory/metrics.ts` — Declares the Prometheus gauges that the inventory module owns, and registers them on the shared `metricsRegistry`. They live in the module rather than in `infrastructure`, following the same convention as `src/modules/account/metrics.ts`. Each gauge is computed at scrape time through `collect`, so values are read fresh from the repositories and services whenever Prometheus scrapes.
- `src/modules/inventory/model.ts` — Defines the three Mongoose collections the inventory module owns: the stock level (the only place `onHand`/`reserved` live, since the product record holds no stock), the stock-movement ledger, and the reservation (hold). It holds the schemas, document types, indexes, serialization transforms and model instances. Queries live in `./repository` and rules in `./services`.
- `src/modules/inventory/module.ts` — Manifest entry for the `inventory` module. The module owns stock counters (in its own `stocklevels` collection), the reservation lifecycle, and the ledger behind them. This file declares the module to the kernel registry. It mounts routes, jobs, config, locales and observability figures, and it subscribes to domain events from `products` and from itself.
- `src/modules/inventory/module.yaml` — Declares the metadata for the `inventory` module: its summary ("The only writer of stock in the application"), its subdomain classification, tags, module dependencies, and a scheduled background job that clears stale checkout holds.
- `src/modules/inventory/openapi.yaml` — OpenAPI 3.1.0 contract (version `0.1.0`) for the inventory module. It describes the admin-facing endpoints for stock counters, preorder allowances and the stock-movement ledger. It also declares the module's `Inventory` tag (family `Catalogue`) and its module-level error code.
- `src/modules/inventory/presenter.ts` — Converts inventory stock counters into the wire shapes declared in `openapi.yaml` (`InventoryLevel`, `PreorderLevel`). The counters belong to the inventory module; the title and release date belong to `products`, so the services read them and pass them in as plain facts. The presenter never reaches into another module.
- `src/modules/inventory/repository.ts` — Persistence layer for the three collections the inventory module owns: stock levels, stock movements (a ledger), and reservations. It wraps the Mongoose models with repositories, applies every stock write as a conditional update, and keeps `available` in step with the counters. Business rules live in `./services`. Exported types are written out explicitly because inferred Mongoose generics are too large for TypeScript to serialize at an export boundary (TS7056).
- `src/modules/inventory/routes.ts` — Defines the Express route table for the inventory module. Every route is staff-only; there is deliberately no customer-facing route, since shoppers see stock only via `available` on the product. Routes require different permission keys: `manager` can read levels without moving stock, while `warehouse` moves stock through `create:StockMovement`.
- `src/modules/inventory/services/admin.ts` — Implements the operator's own stock writes for the inventory module: receiving a delivery, adjusting stock after a stocktake, and setting a product's backorder limit. Each write checks that the product exists, applies the change, audits it, and returns the fresh inventory level as a success or reject response.
- `src/modules/inventory/services/allocate.ts` — Hands newly arrived stock to paid preorders waiting for it, oldest payment first. It runs inside the stock receipt's own transaction, so units are never sellable by others between arriving and being allocated. A paid preorder's claim (`backordered`) becomes a real hold (`reserved`) on real units: `available` drops by the allocated amount, the shelf count is unchanged, and the order's hold carries those units as ordinary `stock` lines that ship, restock and release like any other.
- `src/modules/inventory/services/availability.ts` — Implements the availability reads: what a shopper is told about a product's stock, served under the catalogue's URLs (`GET /products/{id}/availability` and `GET /products/availability?id=…`). It also owns the Redis cache for these answers: one `availability:<id>` entry per product, with a 60-second TTL. The TTL covers what no write announces, such as a release or restock date passing or the shop's calendar day changing.
- `src/modules/inventory/services/holds.ts` — Handles what happens to an order's stock hold after it is taken: commit at payment, ship, release, extend, and the availability-cache refresh. Each state change claims the hold with a conditional status write and moves per-line counters in the same transaction, so the move is both at-most-once and all-or-nothing.
- `src/modules/inventory/services/index.ts` — Barrel file for the inventory module's service layer. It imports the per-flow functions from sibling files and exposes them as a single `inventoryService` object, along with the module's public types. The header comment states the module's rule: stock counters only change together with a ledger row, both inside `applyTransition`, which every function goes through.
- `src/modules/inventory/services/levels.ts` — Owns stock-level rows and the reads built on them for the inventory module: the stock board, the preorder board, the low-stock gauge, single-level lookup, availability for checkout, and the stock-movement ledger. It also holds the two lifecycle helpers that `module.ts` listeners use to create and erase a product's level row.
- `src/modules/inventory/services/orphan-counter.ts` — Defines the Prometheus counter behind the `PaidOrderWithoutHold` alert. It is kept separate from `src/modules/cart/metrics.ts` on purpose. That file registers two gauges whose `collect` queries the database, so importing it here would put those gauges on the registry of every test or process that only imports the holds. Runbook: `src/modules/inventory/services/transition.ts` (the "orphaned-hold" section referenced in the file's comments).
- `src/modules/inventory/services/reserve.ts` — Takes a stock hold for an order using an all-or-nothing rule: every line is held, or none is and anything already taken is given back. It makes checkout retries safe and keeps the hold record consistent with the stock counters, even if the process dies partway through.
- `src/modules/inventory/services/returns.ts` — Puts returned goods (units a customer sent back and staff received) back into stock, inside a transaction owned by the caller. It writes one `restock` ledger movement per line, then runs backorder allocation so waiting buyers are served from the newly sellable units.
- `src/modules/inventory/services/sweep.ts` — Implements the reservation expiry tick. Every hold whose window has closed is released (its units go back to stock) and a `RESERVATION_EXPIRED` event is announced so the `orders` module can cancel the still-pending order behind it.
- `src/modules/inventory/services/top-up.ts` — Sets units aside again for an order whose parcel was lost. Units already left the shelf when the parcel shipped, so this reserves whatever the shelf currently has free and records the remainder as "owed", a claim on the restock that sits outside the preorder/backorder cap. It never touches units held for other orders.
- `src/modules/inventory/services/transition.ts` — The single chokepoint for stock changes in the inventory module. Every counter move and its matching ledger row (stock movement) go through `applyTransition`. Named transitions published by sibling services decide what may move. This file performs the guarded write and records it.
- `src/modules/inventory/services/types.ts` — Type-only module defining the input and output shapes of the inventory stock operations (reserve, top-up, levels, ledger reads). It holds no runtime logic. It gives the service files and their callers one shared vocabulary for stock lines, shortfalls, hold outcomes and read filters.
- `src/modules/inventory/tests/contract/api.contract.test.ts` — HTTP-level contract tests for the `/inventory` API. Each test pins one contract branch reached over HTTP: the two reads (levels, movements), the two write transitions (receive, adjust) with their 200/404/409/422 outcomes, the reservation sweep, and the 401/403 checks that keep stock counters away from customers. The transitions' own business rules are covered in the unit suite, not here.
- `src/modules/inventory/tests/contract/availability.contract.test.ts` — Contract tests for the availability reads under `/products`. They cover the single-product read, the batch read, the batch size bound, the rule for omitting products, and who may see a hidden product. The rule that turns settings and counts into an availability value is tested in the products unit suite, not here.
- `src/modules/inventory/tests/factories.ts` — The test-side entry point into the `inventory` module's storage, for tests in sibling modules. Those modules' import boundaries forbid reaching `../repository` or `../model` directly. This file lets them read stock rows and force stock state without breaking that boundary.
- `src/modules/inventory/tests/integration/availability-cache.test.ts` — Integration test that checks the per-product availability cache (60-second TTL). It checks that every change to a product's stock or state clears that product's entry, so the next read shows the new answer. A stale `in_stock` answer would otherwise lead to a sale that checkout then refuses. The routes, service, stock funnel, outbox and listeners are real. Only the cache adapter's value functions are replaced.
- `src/modules/inventory/tests/integration/backorder-arrivals.test.ts` — Integration tests for the rule that every write that makes a unit sellable first serves paid buyers waiting on a backorder, in the write's own transaction. The module doc lists the triggers: a stocktake that finds units, a returned parcel, an expired or canceled hold, and a remainder cancel. A plain receipt is not the only trigger. It links to `docs/modules/inventory-reservations.md#preorders`.
- `src/modules/inventory/tests/integration/backorder-spill.test.ts` — Integration tests for reserving an order line that "may spill": units available on the shelf are reserved as stock, and any remainder is claimed against the product's backorder cap. All of this happens in one transaction. The tests check the stock-level counters and the per-item `kind` recorded on the hold. See `docs/modules/inventory-reservations.md#preorders`.
- `src/modules/inventory/tests/integration/backorder-unlimited.test.ts` — Integration tests for the inventory module's backorder cap semantics. They cover three cases: an unlimited cap (`backorderLimit: null`), a closed cap (`0`), and a stock level row that lacks the `backorderLimit` field entirely. The file documents that a missing field is treated as closed, not unlimited. Its header links to `docs/modules/inventory-reservations.md#preorders`.
- `src/modules/inventory/tests/integration/cache-invalidation.test.ts` — Integration tests pinning down what stock writes do to the cache. Stock writes (receipt, adjustment, sweep, a return's restock) must not clear the `products` cache tag, because the product response carries no stock. They must delete the per-product availability entry of every product they move, once per line of a multi-line checkout.
- `src/modules/inventory/tests/integration/figures.test.ts` — Integration test for the two figures the `inventory` module contributes to the observability overview. It pins the exact figure keys, because the overview names no shop figure and a renamed key would otherwise go unnoticed. It also checks the values each figure computes against a real test database.
- `src/modules/inventory/tests/integration/hold-crash-window.test.ts` — Integration tests for the inventory hold lifecycle. They check that a failure partway through a hold operation leaves no half-finished state. The hold's status claim and the per-line counter moves happen in one transaction. If a write throws, the claim is undone too. A retry can then claim the hold again and finish, instead of finding it closed and reporting "already done" while the counters never moved. After the failed call and after the retry, the stock level must agree with the hold's status.
- `src/modules/inventory/tests/integration/ledger.property.test.ts` — A property-based integration test (fast-check) asserting that replaying a product's stock-movement ledger reproduces its stored `onHand` and `reserved` counters for any generated sequence of inventory operations. It runs against a real Mongo database rather than mocks, with a fixed seed for reproducibility.
- `src/modules/inventory/tests/integration/live-availability.test.ts` — Integration tests for `inventoryService.liveAvailabilityOf`. This is the availability the cart clamps from. It reads the ledger directly on every call and never uses the 60-second cache. The tests guard against a clamp that works from a stale cached number and lets a cart write through on a sale the cache hasn't seen. They run against the real service, ledger and catalogue, with the real cache adapter. Without Redis that adapter answers every read with a miss, so only a live read can see a stock move.
- `src/modules/inventory/tests/integration/multi-line-race.test.ts` — Integration test for hold reservation in the inventory module. It races two multi-line holds on the same two products, listed in opposite order. It checks that exactly one hold stands, so the system never refuses both orders when the stock covers one. The reservation logic takes its lines in a canonical order (sorted by product id), and that ordering is what prevents the both-refused outcome. The test forces the interleaving with a barrier, so it runs the same way every time.
- `src/modules/inventory/tests/integration/multi-line-reserve.property.test.ts` — A property-based integration test (fast-check, real seeded Mongo) that checks the inventory stock level stays consistent with open reservations across arbitrary sequences of multi-line holds, shipments, releases and expiries. It states two invariants over generated sequences instead of hand-picked examples:
- `src/modules/inventory/tests/integration/opening-stock.test.ts` — Integration test verifying that the inventory module's `PRODUCT_CREATED` listener is idempotent under the outbox's at-least-once delivery. A redelivered event must find the existing stock level, change nothing, and never book a movement.
- `src/modules/inventory/tests/integration/preorder.test.ts` — Integration test suite for the preorder allowance in the inventory module. It exercises the behavior through the service entry points (`inventoryService`): claiming against `backorderLimit` rather than the shelf, the payment that stamps the queue key, a receipt that allocates oldest payment first, and what release or expiry gives back. It refers to `docs/modules/inventory-reservations.md#preorders`.
- `src/modules/inventory/tests/integration/repository.test.ts` — Integration tests for `stockLevelRepository`'s aggregate reads against a real Mongo instance. They cover the empty-collection answers (where `$group`/`$facet` pipelines return no row, so the `.at(0)` guard is asserted) and the way the two stock gauges count different populations. The transition path (`applyDelta`, `insertIfAbsent`) is deliberately left to the transition service's own tests.
- `src/modules/inventory/tests/integration/service.test.ts` — Integration tests for the inventory service's own edges, run against a real Mongo because every guarantee is a conditional write. The cross-module lifecycle is covered by `src/modules/cart/tests/integration/stock.test.ts` and the replay invariant by `ledger.property.test.ts`. This file covers the exactly-once claims, the two admin transitions and their refusals, and the sweep.
- `src/modules/inventory/tests/integration/top-up.test.ts` — Integration tests for topping up an order's stock hold after a parcel was lost. They cover `inventoryService.reserveMoreForOrder` and `releaseTopUpForOrder` against a real test database. The tests pin down these rules:
- `src/modules/inventory/tests/unit/hold-lines.test.ts` — Unit tests for the pure hold-line arithmetic in the inventory domain: `takeFromHold` (removing lines from a hold, as in a partial shipment or a canceled remainder) and `withAdded` (adding lines to a hold). No I/O or mocks are involved; every test is plain input/output.
- `src/modules/inventory/tests/unit/presenter.test.ts` — Unit tests for the wire form of the inventory stock counters. They pin down one rule: a stored `null` backorder cap is serialized as an absent key, never as `null`, while a cap of `0` is still reported.
- `src/modules/inventory/tests/unit/routes.test.ts` — Unit tests for the inventory module's route table. They check that every route is staff-only: each sits behind the identity guard (`getAuth` plus an auth-or-credential check) and a `requirePermission` guard. There is no customer-facing inventory route, because shoppers see stock through `available` on the product page. The tests fail if a route is mounted above the guard or loses its permission check.
- `src/modules/inventory/tests/unit/schema-contract.test.ts` — Unit tests that pin the contracts of the inventory module's two Mongoose schemas: the stock ledger (`stockMovementSchema`) and the reservation hold (`reservationSchema`). The rules asserted here are enforced by the database (unique indexes, defaults, required paths), not by any code path. If one is weakened, nothing else fails, and the guarantee silently disappears. These tests are the only guard.
- `src/modules/inventory/tests/unit/stock-writes-name-a-caller.test.ts` — A compile-time test asserting that `inventoryService.receive` and `inventoryService.adjust` cannot be called without a caller argument. The module doc states that these methods move stock, so each must name the caller who answers for it, and that the audit row is written against that caller.
- `src/modules/inventory/tests/unit/sweep-cap.test.ts` — Unit tests for the cap on the reservation sweep (`inventoryService.runReservationSweep`). The sweep drains expired reservations in full batches but stops after 50 batches and logs a warning, so a pathological backlog ends a run rather than outliving the job's lease. The tests exercise the loop only, not the actual holds or releases.
- `src/modules/inventory/tests/unit/transitions.test.ts` — Unit tests for `counterDeltaFor`, the inventory transition table that maps a stock movement reason and quantity to signed changes on three counters (`onHandDelta`, `reservedDelta`, `backorderedDelta`). The tests are pure, with no mocks or database. They assert business invariants rather than restating the table, so a wrongly copied table would still fail.

---
[[target-repo_INDEX|← target-repo index]]
