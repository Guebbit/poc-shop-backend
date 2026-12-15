---
source: src/modules/orders/tests/spec-world.ts
source_sha256: 9b5f02cf99a535ce69ec1b2ac82fcafaaabbb00f6c6df87a1036ce740e743ecb
context_sha256: 7785dc99234a00131ac84312362cc651b6b1f81be30fa6aff40cc44b5b95ee92
generated_at: 2026-12-14T13:34:27.347201+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/spec-world.ts

## Purpose
Declares what the `orders` module contributes to the shared "world" used by the sweep tests. It seeds one order for the already-seeded product, owned by the account the sweep runs as. That order supplies the `{orderId}` value for path parameters and for every `/orders/...` path.

## Key elements
- **`specWorld`** (exported `SpecWorldContribution`) is the module's single contribution:
  - `key: 'orderId'` is the world entry this contribution provides.
  - `needs: ['productId']` means the product must be seeded first.
  - `seed(owner, world)` reads the product with `readProduct(world.productId)`. It throws `spec-world: the seeded product is gone` if the product is missing. Otherwise it calls `createOrder(owner, [toOrderItem(product, 1)])`, which creates an order with one unit of that product. It resolves to `String(order._id)`.
  - `prepareForDelete(id)` calls `forceOrderStatus(id, 'canceled')` and discards the result. The code comment says an order can be deleted only once it is canceled.
  - `parameters: ['orderId']` names the path parameter this value fills.
  - `pathPrefixes: [/^\/orders\//]` matches the paths this value applies to.
  - `personalData: 'orders'` is the personal-data tag for this contribution. The file doesn't show how it is consumed.

## Relationships
- `tests/support/spec-world.ts` (imported as `@tests/spec-world`) is where the `SpecWorldContribution` type comes from. It is the framework that consumes this contribution.
- `src/modules/products/tests/factories.ts` supplies `readProduct`, which loads the product seeded under `productId`.
- `src/modules/orders/tests/factories.ts` (imported as `./factories`) supplies `createOrder`, `forceOrderStatus` and `toOrderItem`.

## Notes
- The order embeds the same product row as the world's product, because it uses one unit of it.
- The module doc has a `@see` reference to the "What to clean up by hand" section of a module-removal doc. That section likely matters when removing the `orders` module, since this file is a hand-maintained contribution.
