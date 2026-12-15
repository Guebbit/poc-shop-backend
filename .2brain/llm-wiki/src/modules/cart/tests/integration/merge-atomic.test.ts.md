---
source: src/modules/cart/tests/integration/merge-atomic.test.ts
source_sha256: a357e086cdd1f2450f00e0caa7fdc310b9974303307b92eb35c83a94c6616e5f
context_sha256: 0d0c26baf411e559980a0a8827fa3ce52f4273a32ab5efa21efc540fc5097c09
generated_at: 2026-12-14T12:24:58.722045+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/merge-atomic.test.ts

## Purpose
Integration tests (real test DB) for the cart module's atomicity guarantees. `cartService.merge` (guest lines into a user's cart) and `cartService.reorderIntoCart` must commit all lines in a single write or none. A failed request leaves the cart unchanged, so a resend can't duplicate lines. A cart that changes mid-request is re-planned instead of overwritten. A failure in the "removed lines" notice cannot turn a successful merge into an error.

## Key elements
- **`jest.mock` of the analytics module**: replaces `emitAnalyticsEvent` with a `jest.fn` wrapping the real one. `jest.spyOn` can't redefine the non-configurable namespace property under the swc transform used by mutation runs. The same approach is used in `merge-effects.test.ts`.
- **`setupTestDb()` / `afterEach(jest.restoreAllMocks)`**: DB setup, and spy cleanup after each test.
- **`heldBy(userId)`**: reads the cart through `cartRepository.findByUserId` and returns a `productId → quantity` map. It is empty if the user has no cart.
- **`lineOf(product, quantity)`**: builds a guest line from a product document.
- **`describe('a merge is one write')`**:
  - Merging several lines calls `cartModel.findOneAndUpdate` exactly once, with quantities summed.
  - If `cartRepository.replaceLinesIfUnchanged` rejects, the cart is unchanged and no analytics event is emitted. A resend then lands each line once.
  - If no line can be added (the product is removed), no cart is created, no write is attempted, and no analytics event is emitted. The result line has `reason: 'removed'` and `resulting: 0`.
- **`describe('a cart that changes during a merge')`**:
  - A concurrent `addItemById` is injected inside the first `replaceLinesIfUnchanged` call. The first write is refused and the merge re-plans. The result is `reason: 'summed'` with the concurrent add kept, and exactly one cart-item-updated analytics event is emitted.
  - The same re-plan happens when the cart did not exist at plan time and is created meanwhile.
  - If `replaceLinesIfUnchanged` always resolves `null`, the merge rejects with `'exhausted retries'` and writes nothing.
- **`describe('the notice about removed lines')`**: when `productService.titlesOf` rejects, the merge still succeeds. The `CART_MERGE_REFUSED` domain event is still published, with `titles: {}` for the removed line. The error is logged once, and the remaining valid line is written.
- **`describe('a reorder is one write too')`**:
  - A failed write makes `reorderIntoCart` return `success: false` and leaves the cart unchanged. A retry succeeds and lands each line once.
  - On success, the result carries the cart returned by the write.

## Relationships
- Exercises `cartService` (`../../services`), `cartRepository` (`replaceLinesIfUnchanged`, `findByUserId`), and `cartModel` (`findOneAndUpdate` spy).
- Uses the cart analytics events (`../../analytics`) and `CART_MERGE_REFUSED` (`../../events`) for assertions.
- Subscribes to domain events with `onDomainEvent` and `resetDomainEvents` from `@kernel/events`.
- Spies on the logger from `@infrastructure/adapters/logger`.
- Wraps `emitAnalyticsEvent` from `@infrastructure/observability/analytics`, observed with `observePort` from `@tests/ports`.
- Uses `productService` from `@modules/products` (`removeById`, `titlesOf`). Test data comes from the user, product and order factories. `@tests/callers` supplies `testCallerContext` and `asCustomer`.

## Notes
- Concurrency is simulated deterministically. `replaceLinesIfUnchanged` is mocked once to run a competing `addItemById` before calling the real write, so the version check fails.
- `removeById(id, true)` and `removeById(id, false)` are used to produce removed products. The tests don't say what the second argument means.
