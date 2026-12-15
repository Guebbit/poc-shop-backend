---
source: src/modules/products/services/remove.ts
source_sha256: 1d5225bf69c74375574a2dcb0b42156dab695c2319fbf02897d127569f2a390e
context_sha256: 78ad29f351ac26c9b60e9b2c22bbdd9fb5c86b84886db66386da3bfad8f564b9
generated_at: 2026-12-14T13:53:57.916747+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/services/remove.ts

## Purpose
Implements soft delete, hard delete and restore of products, and announces each through the transactional outbox. The delete and its event are written in one transaction, so the event exists only if the delete committed.

## Key elements
- `removeById(id, hardDelete = false, context?)` (exported): loads the product through `productRepository.findById`. It returns a 404 reject (`products.not-found`) if the product is missing, and otherwise delegates to `remove`.
- `restoreById(id, context?)` (exported): clears `deletedAt` and saves the product inside `announceInTransaction`, which emits `PRODUCT_TERMS_CHANGED`. It records the audit action `ADMIN_PRODUCT_RESTORED`. It returns 404 if the product is missing and 409 (`ERROR_CODES.PRODUCT_NOT_DELETED`) if the product is not soft-deleted.
- `remove(product, hardDelete, context?)` (internal):
  - **Hard delete:** deletes the row and calls `removeTranslations('product', [id], session)` in the same transaction. After the commit it removes the image through `imageStore.remove(product.imageUrl)`, then audits and returns `generateSuccess(undefined, 200)`.
  - **Soft delete:** if `deletedAt` is already set, it returns success with the product and does nothing else. Otherwise it stamps `deletedAt = new Date()`, saves the product, audits it and returns the saved product.
- `announceDeleted(product, hardDelete, write)` (internal): reads the titles with `titlesOf` before the write, then runs the write through `announceInTransaction`. The event is `PRODUCT_DELETED` with payload `{ productId, hardDelete, titles }`, and the aggregate ID is the product ID.

## Relationships
- **`../repository`** (`productRepository`): provides `findById`, `save` and `deleteOne`. The last two take the transaction session.
- **`@kernel/outbox`** (`announceInTransaction`): writes the event in the same transaction as the write.
- **`../events`**: supplies `PRODUCT_DELETED` and `PRODUCT_TERMS_CHANGED`.
- **`./lookups`** (`titlesOf`): supplies the titles carried in the delete event.
- **`@kernel/translation`** (`removeTranslations`): deletes translations on a hard delete only.
- **`@infrastructure/adapters/image-store`**: deletes the image file after a hard delete.
- **`@infrastructure/observability/audit`** (`recordAudit`) and **`../audit`** (`productsAuditActions`): record the `ADMIN_PRODUCT_DELETED` and `ADMIN_PRODUCT_RESTORED` audit rows.
- **`@infrastructure/http/response`**: provides `generateSuccess` and `generateReject`.
- **`@infrastructure/i18n`** (`t`): provides the localized error messages.
- **`../model`** (`ProductDocument`) and **`@types`** (`CallerContext`): provide types.

## Notes
- The titles are read before a hard delete because the delete removes the other languages' rows. The event therefore carries the names that subscribers print.
- The event does not distinguish soft from hard delete by name. Subscribers use `hardDelete` on the payload to tell them apart, for example `inventory`'s level row. Translations go through the port rather than the event because a soft delete can be restored.
- Soft delete is idempotent, so a repeated DELETE is a no-op and emits no second event. Undoing a delete is `restoreById`'s job.
- Restore only clears `deletedAt`. It does not bring back what the delete set in motion, such as emptied carts and wishlists.
- The module does not know who subscribes to the events, which keeps the dependency arrow one-way. The response does not wait for the cascade.
- On a hard delete, the image removal and the audit run after the transaction commits, so they are not part of it.
- Audit is skipped silently when `context` is omitted (`recordAudit` is called with `undefined`).
