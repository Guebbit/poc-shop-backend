---
source: src/modules/products/asyncapi.domain-events.yaml
source_sha256: 7a5a46e92c43f253ae663d0df942b5397142fda5be8eeb9e60adec68ab7c5e42
context_sha256: c9c7add4a496149309d2503a669606eeaabe46618310cf6e7a1700da4a74d8af
generated_at: 2026-12-14T13:48:44.533701+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment (not a standalone document) declaring the domain events the products module emits. It is merged into the backend-only `domain-events` section of `shared/contracts/asyncapi.domain-events.yaml`. It defines the channels, send operations, messages and payload schemas for product lifecycle and availability-related changes.

## Key elements
All channels use `x-transport: outbox`: the event is written in the same transaction as the change that causes it. Every operation has `action: send`.

- **`domain.product.deleted`** (`product.deleted`, op `domainProductDeleted`): fired when a product is soft- or hard-deleted. It is the only catalogue event that pulls cart and wishlist lines. Payload: `productId`, `hardDelete` (boolean), `titles` (a map of language to name, read before a hard delete drops the translation rows). Required: all three.
- **`domain.product.created`** (`product.created`, op `domainProductCreated`): fired on creation only, never on update. `inventory` is the sole listener and opens the stock level at zero. Payload: `productId`.
- **`domain.product.release_date_changed`** (op `domainProductReleaseDateChanged`): `releaseDate` was moved, set or cleared. `delivery` listens and decides per waiting fulfillment order whether to notify the buyer or cancel. Payload: `productId`, optional `from` and `to` (ISO 8601 strings). `from` is absent for a first date and `to` for a cleared one.
- **`domain.product.restock_date_changed`** (op `domainProductRestockDateChanged`): the same shape as the release-date event, but for `restockDate` and the owed units of a released product. `delivery` also handles it.
- **`domain.product.terms_changed`** (op `domainProductTermsChanged`): fired when `purchasable`, `allowBackorder`, `active`, `releaseDate` or `restockDate` changes, or when a product is restored from a soft delete. `inventory` listens and deletes its cached per-product availability key. The payload carries only `productId`.
- **`components.messages` / `components.schemas`**: one `Product…DomainEvent` message per channel, each pointing to a `…Payload` schema. All schemas set `additionalProperties: false`.

## Relationships
- `src/modules/products/cases/availability.cases.yaml` is a neighbor in the dependency graph. The cases file's content isn't shown, so no specific interaction is documented here. Availability behavior ties to `terms_changed`, the release/restock date events and the cache invalidation in `inventory`.

## Notes
- Listeners must be idempotent on `meta.eventId`, because the outbox redelivers until every listener has handled the event.
- Hiding a product or taking it off sale emits no delete event. Restoring a product does not undo what a delete set in motion, but it does emit `terms_changed`.
- `inventory` deletes the stock level row only when `hardDelete` is `true`, so that a restore can still find it.
- `notifications` can quote a product's name in a later message, using `titles`.
- `inventory` already imports the products module, so the products module cannot import back into it without creating a cycle. This is why `product.created` is an event.
- Stock never travels on these events. Units enter only through `POST /inventory/levels/{productId}/receive`.
