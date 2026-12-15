---
source: src/modules/delivery/tests/spec-world.ts
source_sha256: c425616712ecfe211789db3788a673b1b7049db1250b332d112258275d83ee68
context_sha256: 32b568fa54c3be1d2aabe6a61a28fb3fdad2d3c363f12223e363fae63a785ce5
generated_at: 2026-12-14T12:36:52.986189+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/spec-world.ts

## Purpose
Declares what the `delivery` module contributes to the shared "spec world" used by the sweeps. It seeds a fulfillment order that belongs to a paid preorder of the account the sweep runs as. That order supplies the `{id}` value for routes under `/delivery`.

## Key elements
- `specWorld` (exported, typed `SpecWorldContribution`) is the module's single contribution, with these fields:
  - `key: 'fulfillmentOrderId'` is the name under which the seeded id is exposed.
  - `seed(owner)` creates a paid preorder and returns the id of its fulfillment order as a string.
    - The preorder has one line with `quantity: 1` and a `releaseDate` 30 days from now (`Date.now() + 30 * DAY_MS`).
    - It calls `paidPreorderOrder(lines, owner)` to create the order, then `fulfillmentOrdersOf(orderId)` to read back its fulfillment orders. It takes the first one and returns `String(_id)`.
  - `pathPrefixes: [/^\/delivery\//]` limits the contribution to paths starting with `/delivery/`.
  - `personalData: 'fulfillmentOrders'` names the collection that holds personal data for this contribution.

## Relationships
- `@tests/spec-world` (`tests/support/spec-world.ts`) provides the `SpecWorldContribution` type that `specWorld` must satisfy. The sweep harness uses this contribution.
- `./factories` provides `paidPreorderOrder` and `fulfillmentOrdersOf`, which `seed` uses to build and read back the data.
- `@domain-primitives/time` (`src/domain-primitives/time.ts`) provides `DAY_MS` for the 30-day release offset.

## Notes
- The doc comment says that reading the fulfillment orders is what creates them. `seed` therefore depends on `fulfillmentOrdersOf` to produce the order, and it destructures the first result without any check.
- The module header's `@see` tag points to a section named "what to clean up by hand" in a module-removal document. This suggests the file is one of the things to clean up by hand when the `delivery` module is removed.
