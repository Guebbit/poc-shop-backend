---
source: src/modules/cart/services/items.ts
source_sha256: ee8df6f58a30b1588abad2c2ff86bf5b02722910fee73b99fa411f6d9605c17c
context_sha256: b2e7ba6d31c9f94e14a6c5f36ffe81de0c93546682e4880c51029d0ed2158923
generated_at: 2026-12-14T12:21:22.884882+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/items.ts

## Purpose
Service-layer operations for reading a user's cart and changing the items in it. Each operation is one write plus the join that prices the answer. The operations that name a product return a response envelope (`ResponseSuccess<CartView> | ResponseReject`). Clearing the cart names no product and cannot fail, so it returns no envelope.

## Key elements
- **`cartGet(userId)`**: returns the user's cart lines, each joined with its product (`CartLine[]`), via `readCartLines`.
- **`cartGetForBadge`** (`GET /cart/summary`): returns the `CartView` for the header badge. It never emits an analytics event.
- **`cartGetForView(userId, context)`** (`GET /cart`): returns the same view and emits `CART_VIEWED`. Both read functions share the private `cartViewOf`.
- **`lineLimitReached()`**: exported builder for the 409 `CART_LINE_LIMIT_REACHED` reject. It is used when a new line would exceed the cart's line cap.
- **`quantityLimit()`**: private builder for the 422 `CART_QUANTITY_LIMIT` reject.
- **`upsertCartItem(userId, id, quantity, mode)`**: private core for `'set'`, `'add'` and `'update'` writes. It returns a `LineResult`, which holds the `answer` and, when something was written, `written: { created, quantity }`.
- **`cartItemSetById`** and **`cartItemAddById`**: set or add a quantity by product ID. They take no `CallerContext`, emit no event, and return only the answer. Both default `quantity` to 1.
- **`cartItemAdd`** (`POST /cart/items`): adds to the line, or creates it. It emits the analytics event through `emitItemWritten`.
- **`cartItemUpdateQuantity`** (`PATCH /cart/items/{productId}`): sets the quantity of an existing line. It emits the analytics event through `emitItemWritten`.
- **`trackLineWrite(context, productId, quantity, created)`**: exported. It emits `CART_ITEM_ADDED` when a line was created and `CART_ITEM_UPDATED` otherwise. It is shared with the guest-cart merge.
- **`emitItemWritten`**: private. It fires `trackLineWrite` only when something was written, then returns the answer.
- The file also contains a remove-by-ID operation (documented as returning 404 for a missing cart or line). The visible content cuts off before its body, so it isn't described here.

## Relationships
- **`../repository`**: the `cartRepository` is used for reads and for line writes. The sentinels `QUANTITY_LIMIT`, `LINE_LIMIT` and `NO_LINE` map to 422, 409 and 404 answers.
- **`./clamp`**: `clampLine` limits a requested quantity to available stock and may attach a warning.
- **`../config`**: `cartLineMax()` gives the per-line ceiling that is checked before writing.
- **`../analytics`** and **`@infrastructure/observability/analytics`**: `cartAnalyticsEvents` supplies the event names. `emitAnalyticsEvent` and `buildAnalyticsBase` build and send the events.
- **`../audit`** and **`@infrastructure/observability/audit`**: `cartAuditActions` and `recordAudit` are imported. The visible part of the file doesn't use them.
- **`../domain`**: `basketWeight` and `needsShipping` are imported but not used in the visible part of the file.
- **`../presenter`**: supplies the `CartView` type.
- **`./view`**: `readCartLines`, `toCartView`, `isJoined` and `CartLine`. `toCartView` builds the response view and can attach warnings.
- **`./errors`**: `shippingMethodNotFound` is imported but not used in the visible part.
- **`@infrastructure/http/response`**: `generateSuccess` and `generateReject` build the envelopes.
- **`@infrastructure/i18n`**: `t()` supplies the translated messages.
- **`./reorder`** imports `lineLimitReached` from this file. The wishlist move-to-cart and the guest-cart merge also reach this logic, through `cartItemAddById` and `trackLineWrite`.

## Notes
- **Stock clamps the write instead of rejecting it.** A quantity above stock succeeds at the most available, with a warning. A write that would add nothing leaves the cart unchanged and still answers 200. The stock read can race a sale, so checkout is the real gate.
- **The ceiling check differs by mode.**
  - For `'set'` and `'update'`, `cartLineMax()` is checked before the stock read.
  - For `'add'`, it is checked against the line's quantity after the add.
  - The repository re-checks it atomically.
- **An `'add'` writes the increment**, not the total, so concurrent adds still sum atomically.
- **`'update'` never creates a line.** If the cart doesn't hold the line, it skips the clamp and relies on the repository's 404.
- **The status is always 200**, whether the line was created or changed.
- **The event's `quantity` has two meanings.** It is the units added for add and merge, but the quantity the line now holds for `PATCH`. Don't sum `CART_ITEM_UPDATED` quantities.
- **No event fires** on a refusal, or on a success that wrote nothing, including an identical write (`outcome === 'unchanged'`).
- **The `*ById` variants stay free of `CallerContext`** so tests and callers without one can use them.
