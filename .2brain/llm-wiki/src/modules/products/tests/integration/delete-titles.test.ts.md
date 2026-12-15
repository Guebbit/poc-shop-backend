---
source: src/modules/products/tests/integration/delete-titles.test.ts
source_sha256: 169086c05982707d7509427d062a63b7bc28c34c9a8dcf0ebddcc7586e764cef
context_sha256: 09794205847705af132bb8b363f0bb30c2590a21f3c7c1e7e6a0d6b7db1c6507
generated_at: 2026-12-14T13:55:51.572961+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/delete-titles.test.ts

## Purpose
Integration tests for what the `product.deleted` domain event carries: the product's titles by locale, read *before* a hard delete removes the translation rows. Downstream consumers that outlive the product (e.g. `notifications`) can only quote what travelled with the event, so missing titles can never be recovered later. The file also covers `productService.titlesById`.

## Key elements
- **`jest.mock('@kernel/translation', ...)`**: replaces `readAllTranslations`, `readServedTranslations` and `removeTranslations` with `jest.fn` wrappers around the real implementations. These are recording wrappers rather than spies, because `jest.spyOn` can't redefine the non-configurable property a CommonJS namespace import exposes under the swc transform.
- **`afterEach`**: resets each wrapped function and restores its real implementation, so a stub from one case can't leak into the next.
- **`describe('product.deleted titles')`**: `beforeEach` calls `resetDomainEvents()` and `markDomainEventsWired()`, then subscribes a `deleted` mock to `PRODUCT_DELETED`. Cases:
  - A hard delete emits `{ productId, hardDelete: true, titles: { en: 'Blue mug' } }`.
  - A soft delete emits the same payload with `hardDelete: false`.
  - Ordering: stubs the read and remove calls to record their order, and asserts `['read', 'remove']`. It also asserts that the `en` and `it` titles reach the event.
  - A repeated soft delete on an already-deleted product emits nothing.
- **`describe('productService.titlesById')`**:
  - Returns the names of an existing product, including a soft-deleted one.
  - Returns `{}` for a hard-deleted product.
  - The default language's title comes from the product column, not from a stray default-language translation row. Other locales still come from the translations (`{ en: 'Column title', it: 'Titolo tradotto' }`).

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` provides the test database.
- `products/tests/factories`: `createProduct` creates the fixtures.
- `products/services` (`productService`): `removeById(id, hard)` and `titlesById(id)` are the code under test.
- `products/events`: supplies the `PRODUCT_DELETED` event name.
- `@kernel/events`: `resetDomainEvents`, `markDomainEventsWired` and `onDomainEvent` set up and subscribe to the event bus.
- `@kernel/outbox`: `settleOutboxNudges()` is awaited after each action, so events have been dispatched before assertions run.
- `@kernel/translation`: partly mocked, as described above.

## Notes
- `markDomainEventsWired()` is needed because the relay only dispatches in a process where modules have subscribed.
- Every test that expects an event awaits `settleOutboxNudges()` first. The event is delivered through the outbox, not synchronously.
- The ordering test uses `mockImplementation` and the stray-row test uses `mockResolvedValueOnce`. Both rely on the `afterEach` restore.
