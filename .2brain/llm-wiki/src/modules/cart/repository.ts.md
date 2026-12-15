---
source: src/modules/cart/repository.ts
source_sha256: 7ca738c90863578650b20a1f449cf10ef93460db2110644ddde7a5f084545d55
context_sha256: daf387602fcbd78c2d377f418437cf7d7b140efeeb00bbba05d88c297ee7febd
generated_at: 2026-12-14T12:20:14.157640+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/repository.ts

## Purpose
Cart repository: the repository factory's standard CRUD plus the writes a cart actually takes. These are upserting a line, replacing all lines under a version guard (merge, reorder), removing a line, clearing all lines (plain and version-guarded for checkout), and two cleanup writes for product and user deletion. Concurrency conditions live in the Mongo filters, so they're checked atomically by mongod.

## Key elements
- `upsertLine(userId, productId, quantity, mode, attemptsLeft = 3)`: sets or increments one cart line, creating the cart if the user has none. It resolves to a `LineWrite` or to `QUANTITY_LIMIT`, `LINE_LIMIT` or `NO_LINE`.
  - Each mode's condition sits in the `findOneAndUpdate` filter, using `$elemMatch` on `productId` plus a quantity condition.
  - `'add'` matches only if `quantity <= lineMax - quantity`.
  - `'set'` and `'update'` match only if the stored quantity differs.
  - Every write also does `$inc: { __v: 1 }`.
  - A duplicate-key error on the unique `userId` index is retried, bounded by `attemptsLeft`. It throws `cart: exhausted retries resolving a contended write` when attempts run out.
- `CartLineMode`: `'set' | 'add' | 'update'`. `'update'` is `'set'` for a line the cart must already hold, and never creates one.
- `LineWrite`: `{ cart, outcome: 'created' | 'changed' | 'unchanged' }`.
- `QUANTITY_LIMIT`: returned when an `'add'` would push a line past `cartLineMax()`, or when a new line's quantity alone exceeds it.
- `LINE_LIMIT`: returned when a write would add a new line to a cart already holding `cartMaxLines()`. Existing lines are never refused.
- `NO_LINE`: returned in `'update'` mode when the cart holds no such line.
- `pushNewLine` (internal): `$push`es a new line with upsert.
  - The filter requires `items.<max-1>` to not exist, which enforces the line cap atomically.
  - On a duplicate-key error it does one extra read. It returns `LINE_LIMIT` if the cart is full, and rethrows otherwise so `upsertLine` can retry.
- `unchangedOrPushed`, `unchangedOrMissing`, `resolveAddMiss` (internal): resolve a filter miss with one extra read. They decide between no-op, push, limit, `NO_LINE` and a `RETRY` sentinel.
- Imports: `createRepository`, `toObjectId`, `Repository` and `Wire` come from the repository factory. Their use further down the file is not visible here.

## Relationships
- `src/modules/cart/model.ts`: supplies `cartModel`, `applyCartTransform` and the `CartDocument` type. All queries here go through `cartModel`.
- `src/modules/cart/config.ts`: `cartLineMax()` and `cartMaxLines()` supply the per-line quantity ceiling and the maximum line count. They are read per call.
- `src/infrastructure/persistence/create-repository.ts`: provides `createRepository` (the standard CRUD), `toObjectId` and the `Repository` and `Wire` types.
- `src/infrastructure/persistence/mongo-errors.ts`: `isDuplicateKey` identifies the unique-index collisions that trigger retries.
- `src/modules/cart/services/items.ts`, `src/modules/cart/services/merge.ts`, `src/modules/cart/services/checkout.ts`, `src/modules/cart/services/cleanup.ts`: the cart services sit alongside this repository. Based on the header, the line writes serve items and merge, the version-guarded clear serves checkout, and the cleanup writes serve cleanup.
- Integration tests (`backorder`, `checkout-interleavings`, `checkout-stock-moved`, `checkout-version`, `item-analytics`, `line-availability` under `src/modules/cart/tests/integration/`): exercise these writes.
- `src/infrastructure/adapters/logger.ts`: listed as a neighbor, but no use is visible in the shown portion.

## Notes
- **`__v` is the checkout guard.** Checkout reads the cart's version and later empties it with `clearLinesIfUnchanged`. Any line write that skips `$inc: { __v: 1 }` would be invisible to that guard, and a line added mid-checkout would be silently dropped.
- **No-op writes must not bump `__v`.** An identical `'set'` returns `outcome: 'unchanged'` and writes nothing. Bumping the version would make a repeated PUT fail an in-flight checkout with `CART_CHANGED`.
- **Use `$elemMatch`, not separate `items.x` conditions.** Two separate conditions can match different array elements, so the positional `items.$` can update the wrong line.
- **The `.then<...>` generics are explicit on purpose.** Without them, TypeScript infers the callback's return type from the outer function's declared type and drops the `QUANTITY_LIMIT` branch.
- A filter miss is ambiguous: the line may be absent, or a concurrent write may have changed it. That is why each miss is settled with one more read.
