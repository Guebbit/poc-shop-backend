---
source: src/modules/products/asyncapi.domain-events.yaml
source_sha256: 7a5a46e92c43f253ae663d0df942b5397142fda5be8eeb9e60adec68ab7c5e42
context_sha256: 8001e3b1cfb8c2aef2fe966ba3dd90f4eb96533c361e163cdc8eea4c9cdb568c
generated_at: 2026-12-19T12:04:08.421241+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/asyncapi.domain-events.yaml

## Purpose
An AsyncAPI fragment (not a full document) declaring the domain events the products module emits. Per its header, it is merged into the `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml` and is backend-only. All channels use `x-transport: outbox`, so events are written in the same transaction as the change that triggers them.

## Key elements
Each event has a channel, a `send` operation and a message. Each message points to a payload schema with `additionalProperties: false`.

- **`domain.product.deleted`** (`product.deleted`, op `domainProductDeleted`)
  - Emitted on a soft or hard delete.
  - It is the only catalogue event that pulls cart and wishlist lines. Hiding a product or taking it off sale emits nothing, and a restore doesn't undo the delete.
  - Payload requires `productId`, `hardDelete` (boolean) and `titles` (a map of language to name).
  - `titles` is read before a hard delete drops the translation rows.
  - `hardDelete` marks the destructive case. `inventory` deletes the level row only when it is `true`.
- **`domain.product.created`** (`product.created`, op `domainProductCreated`)
  - Payload is `productId` only.
  - `inventory` is the only listener. It opens a stock level at zero.
  - Stock never rides this event. It is never emitted for an update.
- **`domain.product.release_date_changed`** (op `domainProductReleaseDateChanged`)
  - Payload is `productId`, with optional `from` and `to` as ISO 8601 strings.
  - `from` is absent for a first date and `to` for a cleared one.
  - `delivery` listens to decide, per waiting fulfillment order, whether to notify the buyer and whether silence now means cancel.
- **`domain.product.restock_date_changed`** (op `domainProductRestockDateChanged`)
  - It is the twin of the release-date event, for `restockDate`. It has the same payload shape.
  - `delivery` decides what buyers who already paid are owed.
- **`domain.product.terms_changed`** (op `domainProductTermsChanged`)
  - Emitted when `purchasable`, `allowBackorder`, `active`, `releaseDate` or `restockDate` changes, or when a product is restored from a soft delete.
  - Payload is `productId` only.
  - `inventory` listens and deletes its roughly one-minute availability cache key.

## Relationships
- `src/modules/inventory/module.ts`: listens to `created` (opens a zero stock level), `deleted` (removes the level row only when `hardDelete` is `true`) and `terms_changed` (invalidates the cached availability). The `created` description notes that `inventory` already imports the products module, so importing back would create a cycle.
- `src/modules/delivery/module.ts`: listens to `release_date_changed` and `restock_date_changed` to handle waiting fulfillment orders.
- `src/modules/cart/module.ts` and `src/modules/wishlist/module.ts`: the `deleted` event pulls their lines.
- The `deleted` description also mentions a later `notifications` message that can quote the product's titles. `notifications` is not among the listed neighbors.

## Notes
- Delivery is at-least-once: events are redelivered until every listener has handled them. Listeners must be idempotent on `meta.eventId`.
- The `terms_changed` payload names only the product. Listeners read what they need themselves.
- Soft-delete restores emit `terms_changed`, not an undo of `deleted`.
- Stock enters only through `POST /inventory/levels/{productId}/receive`, never through product events.
