---
source: src/modules/orders/presenter.ts
source_sha256: b50d0f8a3cdf097b46d54da70f1b0b8b494bd2299837700b9f30b82caf2a04c9
context_sha256: 7bb2d75a0e4bf7a669af88ab94f716709605ccd379ba48894f743bfb1360832d
generated_at: 2026-12-14T13:23:21.787620+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/presenter.ts

## Purpose
The single place where stored order documents (and related timeline and purchase-hold records) are converted into the wire contracts exposed by the API (`Order`, `OrderListItem`, `OrderTimelineEntry`, `PurchaseHold`, etc.). `src/modules/orders/services/scope.ts`'s `withActions` builds on it, adding each line's live `current` picture and the caller's permitted actions.

## Key elements
- **`presentOrder(document)`**: calls `document.toJSON()` and casts the result to `Order`. The cast is needed because `toJSON`'s return type is the schema's own `Document['toJSON']` overload.
- **`presentOrderListItem(order, actions)`**: builds one row of the orders list from an `ExportOrder`. It includes only table fields (id, number, statuses, total, currency, optional `paidAt`/`createdAt`/`deletedAt`) plus `actions`. No address, email, line or note is included.
- **`presentTimelineEntry(event, reader)`**: maps a stored `OrderEventDocument` to an `OrderTimelineEntry`.
  - `audience` comes from `TIMELINE_AUDIENCE[type]`.
  - `actor` is included only when `reader` is `'staff'`.
  - `text` is included only when non-empty.
  - It contains the timeline read side's single `as` cast, because storage keeps `type` and `data` apart.
- **`presentTimeline(events, reader)`**: maps `presentTimelineEntry` over an already-filtered page of rows.
- **`presentPurchaseHold(facts, now)`**: returns the hold in force as a `PurchaseHold` (ISO date strings, optional `note`), or `undefined` if there is none. It uses `activeHoldOf`, which excludes expired or lifted holds. Who set the hold is never exposed.
- **`presentPurchaseHoldStanding(facts, now)`**: builds a `PurchaseHoldStanding` for the data export, with the active hold and `flaggedAt` when present.
- **`presentHeldAccount(user, facts, now)`**: builds a `HeldAccount` for the staff list and for the place and lift responses. It combines `userId`, `email` and `username` with the standing. `facts` may be null or undefined, in which case it is treated as `{}`.
- **`textOf` (private)**: decrypts the text of `note_added` rows with `decryptPii`. Other row types' text is returned as stored.

## Relationships
- **`src/modules/orders/model.ts`**: supplies the `OrderDocument` and `OrderEventDocument` types that are presented.
- **`src/modules/orders/domain/index.ts`**: supplies `TIMELINE_AUDIENCE`, `activeHoldOf` and the `PurchaseHoldFacts` type. `src/modules/orders/domain/purchase-hold.ts` and `src/modules/orders/domain/timeline.ts` are the likely underlying sources, but this file imports only through the index.
- **`src/modules/orders/pii.ts`**: `timelineNoteAad` provides the AAD that binds a note's ciphertext to its order id.
- **`src/infrastructure/security/pii-encryption.ts`**: `decryptPii` decrypts staff notes.
- **`src/types/index.ts`**: supplies the contract types returned here (imported as `@types`).
- **`src/modules/orders/services/actions.ts`, `src/modules/orders/services/purchase-hold-records.ts` and `src/modules/orders/services/timeline.ts`**: these neighbors are not imported here. The comments mention `appendTimeline` as the trusted writer of timeline rows and `BUYER_VISIBLE_TYPES` as the audience filter applied in the query. Both are presumably the services' concern, but this file does not confirm that.

## Notes
- The buyer-facing timeline never includes `actor`. Staff see it.
- Audience filtering is not done here. The query narrows rows first (`BUYER_VISIBLE_TYPES`), so a buyer's page and its count agree.
- Timeline note decryption happens on every read through `textOf`. The export reuses `presentTimelineEntry`, so it inherits the same behavior and does not cast again.
- Optional fields are omitted entirely, via conditional spreads, rather than set to `undefined`.
- `presentOrder` relies on `toJSON` (see `serialize.ts`) to emit no date or id objects. Contract tests cover the remaining shape.
