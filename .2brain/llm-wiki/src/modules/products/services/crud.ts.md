---
source: src/modules/products/services/crud.ts
source_sha256: c02be654f3288f44b19812ec7784496676c4b81621ee4babaf43fc6fa68c4218
context_sha256: 54f215835676df98065334cdfe9bf55ba2039d59d0a10bc6fe0d5a76547856dc
generated_at: 2026-12-14T13:52:49.485751+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/services/crud.ts

## Purpose
Holds the transaction steps of a product write: what the product document stores and what each write announces. `./translated-write` composes these steps into the create and update entry points.

## Key elements
- **`insertProduct(data, session)`**: creates the product row inside the caller's transaction.
  - Sanitizes `categories` and `tags`.
  - Converts the `releaseDate`/`restockDate` days to shop-midnight `Date`s with `startOfShopDay`.
  - Enqueues a `PRODUCT_CREATED` outbox event in the same session.
  - The row carries no stock. `inventory` subscribes to the event and opens the stock level at zero.
- **`finishCreate(product, context)`**: post-commit work for a create.
  - Nudges the outbox relay.
  - Re-reads the product.
  - Records the `ADMIN_PRODUCT_CREATED` audit entry.
  - Hands a pending image to the queue.
  - Each step is wrapped in `afterCommit`, so it catches its own failure.
- **`ProductUpdateOutcome`**: the result of a transactional update. It holds the saved `updated` document, the `oldImageUrl` to delete after commit, the audited `changes` as `{ from, to }`, and `changedFields` (free-text fields and the image, by name only).
- **`ProductCreateData` / `ProductUpdateData`** (internal types):
  - Create data adds `pendingImageKey` and takes dates as `YYYY-MM-DD` strings.
  - Update data widens `imageUrl`, `description`, `weight`, `taxClass`, `rateType`, `sku`, `releaseDate` and `restockDate` to accept `null`, which clears the field.
  - Update data also has a `touch` flag. It moves `updatedAt`, and so the `ETag`, when the edit also wrote translation rows outside this document.
- **Audit configuration**:
  - `AUDITED_SCALARS` covers price, tax class, rate type, active, purchasable, allowBackorder, weight, requiresShipping, noWithdrawal and sku.
  - `AUDITED_LISTS` covers categories and tags.
  - `AUDITED_BY_NAME` covers title and description, which are recorded by name only.
  - `PRODUCT_AUDITED_FIELDS` combines them for the shared diff.
- **`auditedChangesOf(product, data)`**: diffs the pre-change document against the update. It sanitizes the lists first, so it compares what will be stored.
- **`applyDate(product, field, requested)`**: mutates the product's release or restock date. `undefined` leaves it alone and `null` clears it. It returns an ISO `{ from, to }` only when the stored instant actually changes.
- **`announceDateChange(...)`**: enqueues the release-date or restock-date changed outbox event in the edit's transaction, if a change occurred.
- **`termsOf(product)`**: builds a comparable string of the availability-deciding settings, because `inventory` keeps a derived answer that must be told when one moves. The visible content cuts off partway through it.
- **`enqueuePendingImage`, `sanitizeStringArray`, `withoutDates`**: small internal helpers. They hand a pending image to the queue after commit, trim and de-duplicate string lists, and strip the two date fields before create.

## Relationships
- **`src/modules/products/repository.ts`**: `productRepository` does the create, `findById` and `writebackImage`.
- **`src/modules/products/model.ts`**: supplies the `ProductDocument` type.
- **`src/modules/products/events.ts`**: supplies `PRODUCT_CREATED`, `PRODUCT_RELEASE_DATE_CHANGED`, `PRODUCT_RESTOCK_DATE_CHANGED` and `PRODUCT_TERMS_CHANGED`.
- **`src/modules/products/audit.ts`**: supplies the product audit actions, including the one used for `ADMIN_PRODUCT_CREATED`.
- **`src/kernel/outbox.ts`**: `enqueueOutboxEvent` writes events in the transaction, and `nudgeOutbox` wakes the relay after commit.
- **`src/infrastructure/runtime/after-commit.ts`**: `afterCommit` wraps each post-commit step so a failure is logged and the saved product is still answered.
- **`src/infrastructure/observability/audit.ts` and `src/infrastructure/observability/audit-changes.ts`**: `recordAudit` writes the audit entry. `auditChanges`, `differs`, `fieldChange` and `AuditedFields` compute the field diffs.
- **`src/infrastructure/persistence/changes.ts`**: `clearedOrValue` is used when setting or clearing a date.
- **`src/infrastructure/adapters/image.worker.ts`**: `enqueueIfImagePending` queues pending images.
- **`src/infrastructure/adapters/image-store.ts`, `src/infrastructure/persistence/versioning.ts`, `src/infrastructure/http/response.ts`, `src/infrastructure/i18n/index.ts`**: the file imports `imageStore`, `applyImageWriteback`, `rearmPrecondition`, `generateSuccess`/`generateReject` and `t`. The visible portion does not use them, so they are probably used in the part of the file that is cut off.

## Notes
- Outbox events are written in the same transaction as the row, so an event exists exactly when the row does.
- `inventory` imports this module, so this module cannot import `inventory` back. That is why stock is opened through the `PRODUCT_CREATED` event.
- `currency` is never stored. It is read live at serialization, so it is omitted from the create data.
- A `pendingImageKey` means the image queue looked ready at upload time. The no-broker path resolves inline before saving.
- The audit trail records free-text fields (`title`, `description`) by name only, and never copies the text.
