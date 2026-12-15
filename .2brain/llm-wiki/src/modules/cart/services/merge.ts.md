---
source: src/modules/cart/services/merge.ts
source_sha256: eeb99af1b4f558c9d179fa4a651c189ab26d1d15805c1269ed8e8acde1700616
context_sha256: 1575fa53ff41b1d02921ff9079adb5aa3ef11ac46369c9191d354534a9af8f44
generated_at: 2026-12-14T12:21:32.850969+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/merge.ts

## Purpose
Implements merging a signed-out (guest) cart into the signed-in user's cart in a single call, behind `POST /cart/merge`. It lives server-side so lines that can't be added become a persistent notification (via the `cart.merge_refused` event), and so stock reads and the cart's line caps are applied in one place.

## Key elements
- **`cartMerge(userId, lines, context)`**: the endpoint handler. It runs `mergeLines`, announces removed lines, and returns a `MergeResult`. The result has the cart view and one result per submitted line in request order. It also has `warnings`, which is included only when non-empty.
- **`mergeLines(userId, lines, context)`**: the core merge, also reused by `./reorder`. It reads the shelves once for all requested products, plans against the cart, and writes all lines in one `replaceLinesIfUnchanged` call. If the cart changed since the read, it re-reads and re-plans, up to `MERGE_ATTEMPTS` (3). After that it throws. If no line grew, it writes nothing and bumps no version. Analytics (`trackLineWrite`) fire only after a successful write.
- **`planLines`** (internal): an in-memory, no-write plan in request order. Each line starts from what earlier lines left, so a product listed twice sees its first line's result. It calls `planMergeLine` per line with the line max, max lines and stock. Per-line problems become results, never throws. `requested` is always the guest's number and `resulting` always the plan's. Stock clamps produce one `stockWarning` per clamped line.
- **`announceRemoved`** (internal): for lines with reason `removed` or `cart_full`, it looks up product titles with `productService.titlesOf`. It then emits `CART_MERGE_REFUSED` with `{ userId, lines }`. It emits nothing if no line was refused.
- **`MergeResult`, `MergeOutcome`**: exported types. `MergeOutcome` carries the written (or read) cart, line results, warnings and the `shelves` map, so callers needn't re-read products.

## Relationships
- **`../domain` (`planMergeLine`)**: holds the per-line decision logic. This file feeds it the quantities, limits and stock.
- **`../repository`**: `findByUserId` for reads and `replaceLinesIfUnchanged` for the version-checked write.
- **`../config`**: supplies `cartLineMax()` and `cartMaxLines()`.
- **`./shelf`**: `readShelf` and `isListed` give the product and stock per id.
- **`./clamp`**: `stockWarning` builds the warnings.
- **`./items`**: `trackLineWrite` records analytics for each grown line.
- **`./view` and `../presenter`**: `toCartView` produces the returned `CartView`.
- **`../model`**: provides the `CartDocument` type.
- **`../events` and `@kernel/events`**: `CART_MERGE_REFUSED` is emitted through `emitDomainEvent`. The `notifications` module listens for it.
- **`@infrastructure/adapters/logger`**: logs failed title lookups.
- **`./reorder`**: reuses `mergeLines`.
- **`./index`**: the services barrel. The file doesn't show what it exports from here.

## Notes
- The write is all-or-nothing and version-checked, so a failure leaves the cart unchanged and a retried request can't add a line twice.
- Unlisted products map to a `NO_SHELF` placeholder (no product, zero stock).
- A failed title lookup is logged and replaced with an empty title map. The notice is a courtesy, so it never turns an already-written merge into an error. A product that no longer exists also gets an empty map.
- Changed quantities appear only in the response, not in notifications. Only `removed` and `cart_full` lines are announced.
- Checkout remains the real stock gate. Merge only clamps and warns.
- The response cart is the one returned by the write, not a second read.
