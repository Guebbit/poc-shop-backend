---
source: src/modules/delivery/tests/unit/fulfillment.test.ts
source_sha256: 40da6c8991fdd26728698086009d872f5293f61aa43376ceeacbcfc67ffc4422
context_sha256: bf8e1054d24ca7577def646247a26a3eb510831db31ad7a25b8f5998317a1b84
generated_at: 2026-12-14T12:37:03.208927+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/unit/fulfillment.test.ts

## Purpose
Unit tests for the pure fulfillment rules in the delivery domain. They cover how order lines are grouped into fulfillment orders, what remains of each line, which status follows from the lines and a hold, and which lines a shipment may carry. The module doc also lists the summary handed to `orders` and the "doors" a fulfillment order offers. Only the first part of the file was visible, so those later areas are not described here.

## Key elements
- `line(productId, quantity, fields?)`: builds a `FulfillmentLine` with nothing shipped or canceled, unless `fields` override that.
- `groupable(productId, quantity, fields?)`: builds a `GroupableLine` with `ships: true` by default.
- `describe('groupOrderLines')`: the grouping rules, called as `groupOrderLines(lines, timezone)`. Cases:
  - An ordinary order becomes one open `physical` fulfillment order. A digital-only order becomes one `digital` one.
  - Digital lines in a mixed order stay in the physical fulfillment order.
  - Each preorder release day gets its own `on_hold` fulfillment order with `holdReason: 'awaiting_stock'`. These are numbered after #1 and ordered by date.
  - A group's `agreedAt` and `expectedAt` are its latest release instant.
  - The release "day" is computed in the shop timezone, tested with `Europe/Rome`.
  - A half-covered backorder line is split. The shelf part ships in the open fulfillment order, and the owed part goes in an `on_hold` one with `cause: 'backorder'` and the promised date.
  - A line the shelf did not cover at all produces no open fulfillment order.
  - A 30-day default promise is marked `defaulted` and kept apart from a dated one.
  - A preorder and a backorder due the same day stay in separate groups.
  - `noWithdrawal` (made-to-order) lines get their own fulfillment order after the ordinary one. This also holds within a preorder release day.
  - A preorder line with no date is treated as ordinary.
  - An empty order gives `[]`.
- `describe('remaining')`: `remainingOfLine`, `remainingOf` and `remainderLines`. Remaining is quantity minus shipped minus canceled. Lines with nothing left are dropped from the remainder.
- `describe('statusOfLines')`: a table (`it.each`) of `statusOfLines(lines, held)` outcomes: `open`, `in_progress`, `on_hold`, `closed` and `canceled`. A hold on a fulfillment order with nothing remaining yields `closed`.
- `describe('checkShipLines')`: starts with the case where no lines, or an empty list, are named. Then it ships everything that remains, returning `{ ok: true, lines }`.
- Also imported: `isFulfillable`, `isHoldable`, `isReleasable`, `isShippable`, `summarize`, `withRemainderCanceled` and `withShipped`. The visible part doesn't show how they are used.

## Relationships
- Imports everything under test from `../../domain`. That index re-exports the rules implemented in `src/modules/delivery/domain/fulfillment.ts`. The types `FulfillmentLine` and `GroupableLine` come from the same place.
- The sibling domain files `lost.ts`, `preorder.ts` and `reship.ts` are graph neighbors. The visible part of this file doesn't use them directly. The preorder grouping behavior tested here may relate to `preorder.ts`.
- The tests touch no cart, email or module wiring, so `cart/*`, `emails.ts` and `module.ts` are not used in the visible part.

## Notes
- The tests are pure. There is no database or service setup, and the shop timezone is passed in as a plain string.
- Preorder and backorder dates are fixed `2026-12-…` UTC instants. Timezone behavior is tested with a Rome winter-time (UTC+1) edge case.
- Where the order of groups matters, the tests use `toEqual` on arrays. In the visible tests, `toSorted()` is used where order doesn't matter.
