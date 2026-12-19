---
source: src/modules/cart/repository.ts
source_sha256: 7ca738c90863578650b20a1f449cf10ef93460db2110644ddde7a5f084545d55
context_sha256: 1317ef4a9d650ac17979ffe64774d83419fcecc4238e5ee685f9414aaf3cd4da
generated_at: 2026-12-19T11:23:48.225178+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/repository.ts

## Purpose
Cart repository: the standard CRUD from the repository factory, plus the writes a cart needs. These are upserting a single line, replacing all lines under a version guard (merge, reorder), removing a line, clearing lines (plainly, or version-guarded for checkout), and the two cleanup writes owed to product and user deletion. Concurrency conditions are pushed into Mongo filters so they are evaluated atomically on the document.

## Key elements
- `CartLineMode` — `'set' | 'add' | 'update'`. Controls how `upsertLine` treats an existing line. `'update'` is `'set'` for a line that must already exist and never creates one.
- `LineWrite` — `{ cart, outcome }`, where outcome is `'created' | 'changed' | 'unchanged'`. An `'unchanged'` result means nothing was written, `__v` included.
- `QUANTITY_LIMIT`, `LINE_LIMIT`, `NO_LINE` — string sentinels returned instead of a `LineWrite` when:
  - an `'add'` would push a line past `cartLineMax()`;
  - a new line would exceed `cartMaxLines()`;
  - `'update'` finds no such line.
- `pushNewLine` — pushes a new line and upserts the cart document if it is missing. It bumps `__v` and puts the line-cap check (`items.<max-1>` must not exist) in the filter. On a duplicate-key error it re-reads to tell a full cart (`LINE_LIMIT`) from a lost race, and rethrows the error in the lost-race case.
- `unchangedOrPushed` — the `'set'` miss path. It returns the cart untouched if the line already holds the quantity, and otherwise calls `pushNewLine`.
- `unchangedOrMissing` — the `'update'` miss path. It returns `unchanged`, `NO_LINE`, or the internal `RETRY` symbol.
- `resolveAddMiss` — the `'add'` miss path. One extra read decides between pushing a new line, `QUANTITY_LIMIT`, `LINE_LIMIT`, or `RETRY`.
- `upsertLine` — the main line write. It uses a filter-guarded `findOneAndUpdate` with `$elemMatch` and `$inc: { __v: 1 }`. On a filter miss it dispatches to the miss resolvers above. It retries on duplicate keys or `RETRY`, with `attemptsLeft` defaulting to 3, and throws when retries are exhausted.
- The rest of the file (the version-guarded replace, line removal, `clearLinesIfUnchanged`, and the product/user-deletion cleanups) is not visible in the provided content. The module doc names those writes, and the `pushNewLine` doc names `clearLinesIfUnchanged`.

## Relationships
- `./model` — supplies `cartModel`, `applyCartTransform` and the `CartDocument` type that the writes run on.
- `./config` — supplies `cartLineMax()` and `cartMaxLines()`, the per-line quantity ceiling and the line-count cap.
- `@infrastructure/persistence/create-repository` — supplies `createRepository`, `toObjectId`, and the `Repository`/`Wire` types.
- `@infrastructure/persistence/mongo-errors` — supplies `isDuplicateKey`, which detects the unique `userId` index collisions that trigger retries.
- The cart services (`checkout`, `cleanup`, `items`, `merge`) and the integration tests are neighbors. The `pushNewLine` doc says checkout depends on the `__v` guard (`clearLinesIfUnchanged`), and the module doc ties cleanup writes to product and user deletion. Their exact call sites are not visible here.

## Notes
- Every line write must `$inc` `__v`. Checkout reads the version and later clears the cart conditionally on it, so a write that skips the bump would be silently lost instead of invalidating the checkout.
- An identical `'set'` must not bump `__v`. Otherwise repeating the same PUT mid-checkout would fail the checkout with `CART_CHANGED`.
- The filters use `$elemMatch` rather than separate `items.x` conditions. Separate conditions can match different array elements, so the positional `$` would update the wrong line.
- Limits are checked in the filter, not in a preceding read, so concurrent requests cannot overshoot. In `'add'` mode the filter requires `quantity <= lineMax - quantity`. `cartLineMax()` is read once per call so the filter and the retry decision agree.
- Several `.then<...>` calls carry explicit generics because TypeScript would otherwise infer the return type from the outer function and drop union branches.
- The result of a miss is ambiguous (no line, or a concurrent change), so each miss resolver does one more read. That read is only a hint. The next attempt's own filter is what commits.
