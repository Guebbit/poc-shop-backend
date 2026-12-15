---
source: src/modules/orders/tests/unit/lifecycle.test.ts
source_sha256: 1860a28a272c49f0db5b545f8c1ac40b06d863192dd060a61fff84394a047569
context_sha256: 93dc836f5e13a0514cd9a89e3dfba9b99ac7430fcae2ec1f6b0abdb52fb4dea2
generated_at: 2026-12-14T13:35:22.509686+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/unit/lifecycle.test.ts

## Purpose
Pure unit tests (no mocks, no database) for the order lifecycle table in `src/modules/orders/domain/lifecycle.ts`. The tests assert the *sentences* the table encodes, such as who may write which status and which moves are terminal or backward. They don't restate the table row by row, because a miscopied table would pass a copied expectation. The file links to `docs/modules/orders-status-and-timeline.md#what-the-lifecycle-table-owns`.

## Key elements
- **Fixtures**
  - `EVERY_STATUS` is `Object.values(OrderStatus)`.
  - `EVERY_ACTOR` is `customer`, `admin`, `system` and `withdrawal`.
  - `REQUEST_ACTORS` is `customer` and `admin`.
  - `FULFILLMENT_SEQUENCE` is `pending → paid → processing → shipped → delivered`. Cancellation is not on it.
  - New statuses and actors are therefore covered without editing the cases.
- **Table sanity** (`ORDER_EVENTS`)
  - Events use only statuses the contract declares.
  - Every event has at least one actor and one origin.
  - No event lands on the status it leaves.
  - Nothing leaves `canceled`. Only `reship` leaves `delivered`.
- **Named events**
  - `ship`, `deliver` and `fulfillmentComplete` (the digital `processing → delivered` edge, system-only) are checked against the table.
  - `UNDELIVERABLE_EVENT` (`processing → canceled`) is kept out of the actor table. `statusesLeadingTo(canceled, 'system')` therefore stays `[pending]`.
  - `expire` leaves only from `pending`.
- **Who may write a status** (using `statusesLeadingTo` and `canTransition`)
  - `paid`: only `system`, from `pending`. An admin can't mark an order paid by hand.
  - `processing`: only `system`, from `paid`, `shipped` or `delivered`.
  - `shipped` and `delivered`: only `system`. Admins are refused.
- **Who may cancel**
  - `customer`: `pending` and `paid`.
  - `admin` and `withdrawal`: `pending`, `paid` and `processing`. `withdrawal` is its own actor.
  - `system`: `pending` only.
  - Nobody can cancel `shipped`.
- **Terminal states**
  - Nobody leaves `canceled`.
  - Only `system` leaves `delivered`, and only to `processing`.
  - Reopening a canceled or delivered order is refused.
- **Direction**
  - A property test over the fulfillment sequence finds the only backward moves, which are system-only `shipped → processing` and `delivered → processing`.
  - The `reship` and `reopen` events are asserted exactly.
  - `canOverrideTo` refuses both backward edges.
- **`canTransition` block**
  - A write that changes nothing is refused for every status and actor.
  - The visible part of the file ends partway through this block.

## Relationships
- `src/modules/orders/domain/lifecycle.ts` is the unit under test. The file imports `ORDER_EVENTS`, `UNDELIVERABLE_EVENT`, `canTransition`, `canOverrideTo`, `statusesLeadingTo`, `statusesReachableFrom` and other predicates and helpers (`isPayable`, `canShip`, `orderActionsFor`, `overridableTargetsFrom`, and so on), plus the `OrderActor` and `OrderEvent` types.
- `src/types/index.ts`, imported as `@types`, supplies the `OrderStatus` enum. That enum drives the exhaustive iteration.

## Notes
- The tests are property-style loops over every actor and status, so a new edge in the wrong direction is caught without a dedicated case.
- Comments tie the rules to outside concerns: the payments glossary's "nothing else may set that status", the refund listener that makes `paid` cancelable, the B21 expiry race, and the consumer withdrawal right (Directive Art. 9).
- Comments say that `processing`, `shipped` and `delivered` are reached through a separate status service (`src/modules/orders/services/status.ts`, reached only through `delivery`). The test doesn't import it.
- The comments say the admin override (`override:Order`, step-up) is the only reachable human path onto `processing`.
