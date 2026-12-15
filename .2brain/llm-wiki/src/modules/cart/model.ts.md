---
source: src/modules/cart/model.ts
source_sha256: bc1614abfb94d20ae83bbfe74a08fc7cd85aa0d710e158789905ae3abb819b2e
context_sha256: bbc7f8b3be1d1eba2f188f71de898f2a8a76655abcfd26a214ab6222ad8a7e0c
generated_at: 2026-12-14T12:18:59.718280+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/model.ts

## Purpose
Defines the Mongoose model for carts. There is one document per user, stored in MongoDB rather than as a user subdocument or in Redis. Redis is cache-only and fails open, which is wrong for the only durable copy of a cart. Field names match `openapi.yaml`'s `CartItem`, so the stored and wire shapes are identical.

## Key elements
- `CartItem`: a stored line, `{ productId: ObjectId, quantity }`. It has no `ref` into `Product` and is never populated.
- `CartDocument`: the document interface. It has `userId`, `items`, optional `shippingMethodId`, timestamps and `__v`. `__v` is declared explicitly because application code reads it.
- `CartModel`: the `Model<CartDocument>` type.
- `CART_LINE_HARD_MAX` (999): the hard ceiling on a line's quantity, used in the schema. The shop's lower, configurable ceiling is `cartLineMax()` in `./config`.
- `cartSchema`: the schema for a cart document.
  - `userId` is `unique` and has `ref: 'User'`.
  - `items` is an array of a line subschema (`_id: false`, `quantity` min 1 and max `CART_LINE_HARD_MAX`) and defaults to `[]`.
  - `timestamps: true`.
- Indexes:
  - A multikey index on `items.productId`, used to find every cart that holds a given product.
  - A TTL index `carts_updatedAt_ttl` on `updatedAt`, with `expireAfterSeconds = NODE_CART_RETENTION_DAYS * DAY_SECONDS`.
- `applyCartTransform`: `applySerialization(cartSchema)`, which handles `_id` → `id` and `__v` removal.
- `cartModel`: the registered `'Cart'` model.

## Relationships
- `@infrastructure/persistence/serialize`: supplies `applySerialization`.
- `./config`: `cartConfig()` supplies `NODE_CART_RETENTION_DAYS`, read at import time.
- `@domain-primitives/time`: supplies `DAY_SECONDS` for the TTL calculation.
- `./repository`: holds the queries. Its `clearLinesIfUnchanged` compares against `__v`, so checkout only empties a cart whose version is unchanged. It is also the consumer of `applyCartTransform`, since the repository factory requires a transform for lean reads.
- `./services/view`: `readCartLines` joins products through `@modules/products`' service (`findManyByIds`) instead of through a Mongoose reference. It builds `CartResponse` by hand.
- `./services/merge`, `./factories`, `./index`: other cart-module files in the dependency graph. The model's own comments don't describe their use of it.
- The unit and integration tests under `src/modules/cart/tests/` and `tests/integration/concurrency/cart-races.test.ts` exercise the schema contract, retention, upsert retry, merge atomicity, item analytics and concurrency.

## Notes
- The unique `userId` index makes one cart per user a database guarantee. Every mutation is meant to be a single `findOneAndUpdate({ userId }, …, { upsert: true })`.
- The retention window is read at import time. Mongo won't change an existing TTL index's `expireAfterSeconds` in place. If you change `NODE_CART_RETENTION_DAYS` and restart, the boot fails. Run `npm run db:sync` to drop and rebuild the index.
- The TTL runs on `updatedAt`, so any cart change restarts the abandonment clock.
- `CART_LINE_HARD_MAX` is a constant, not config, so stored lines stay valid if the configurable ceiling is raised and then lowered.
- Cart lines have no `_id`, because the contract's `CartItem` is `additionalProperties: false`. A line is addressed by its product. A line would get its own id only if a product could fill two lines (variants or options).
- No endpoint serves the document shape, and a cart id never reaches the wire.
- `shippingMethodId` is a plain string naming an entry in `@modules/delivery`'s static `SHIPPING_METHODS`. It is `undefined` until chosen or after `null` clears it.
- Background: `docs/modules/cart.md#the-pipeline`.
