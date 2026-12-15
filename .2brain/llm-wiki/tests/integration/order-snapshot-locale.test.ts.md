---
source: tests/integration/order-snapshot-locale.test.ts
source_sha256: 1f3c4b9e0428dbb94d64553379a07063df824ad11a6ac830af7311fb515b0455
context_sha256: d55c24140f8c1ef434e6d66b7d9a7150f6ae3ec55abbf91cac7d86ffcee0827f
generated_at: 2026-12-14T15:45:10.230447+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/order-snapshot-locale.test.ts

## Purpose
Integration tests verifying that an order line snapshot freezes the **buyer's stored locale** (`user.locale`) at embed time. It does not use the request or caller locale, and it is never re-resolved later. The file lives at the top level of `tests/` rather than under one module because it spans `orders`/`cart` (order creation) and `locales` (translation rows). The header comment says the same reasoning applies to `translation-resolution.test.ts`, the read path this file mirrors.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `FALLBACK`: the constant `'en'`, the fallback locale in the environments this suite runs in (per the comment, see `.env-example`).
- `givenTranslation(productId, locale, fields)`: helper that calls `translationRepository.upsertEntityLocale` for a `'product'` entity. The source is `'human'`. A `'digest'` argument is passed for every locale except the fallback.
- `describe("orderService.create ...")` with three cases:
  - An admin caller with locale `en` places an order for an `it` user. The item gets `locale: 'it'`, the Italian title and description, and keeps the original product `_id`.
  - A user saved as `pt-br` is stored as `pt-BR`. The snapshot reads the canonical `pt-BR` translation row (created via `givenLocale('PT-br')`) and is frozen under `pt-BR`.
  - With no translation present, the snapshot falls back to the source text ("Dog Bed") but still records locale `it`.
- `describe("cartService.orderConfirm ...")`: adds an item to the cart, sets the shipping method to `pickup`, then confirms the order. It asserts `locale: 'it'`, the Italian title, and the preserved product `_id`.

## Relationships
- **Services under test:** `orderService` (`@modules/orders`) via `create`, and `cartService` (`@modules/cart`) via `setItemById` and `orderConfirm`.
- **Cart and locale data access:**
  - `cartRepository` (`cart/repository`) is used to set the shipping method so the cart can be confirmed.
  - `translationRepository` (`locales/repository`) is used to seed translations.
- **Factories:** `createUser` (users), `createProduct` (products), `giveAddress` (addresses) and `givenLocale` (locales) build the fixtures.
- **Test support:**
  - `@tests/callers` provides `testCallerContext` and `callerContextAs('admin')`.
  - `@tests/response` provides `asSuccess`, which unwraps results.
  - `@tests/setup-test-db` provides `setupTestDb`.
  - `@tests/http` is imported for its side effects only.

## Notes
- In the admin-path test the caller's locale (`en`) is deliberately the wrong answer. The assertions require the buyer's locale (`it`) to win.
- The product `_id` assertions guard against a fresh id being minted. A comment says `resolveSnapshotProducts` merges through `.toObject()`, not `.toJSON()`, to keep the id.
- Locale tags are normalized: the user's `pt-br` is stored as `pt-BR`, and the test asserts `user.locale` is `pt-BR`.
- The cart test passes `undefined` as the third argument to `orderConfirm`.
