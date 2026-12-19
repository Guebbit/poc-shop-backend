---
source: tests/integration/order-snapshot-locale.test.ts
source_sha256: 065dd652c2e45e4cab248af51df87c24b97c0e5589feb8a5215385c90e4851bb
context_sha256: 44985fa6d1b68e7262f00406755291f15e4d8de0d9d5d2f6e899b9e81f5ea5c5
generated_at: 2026-12-19T12:37:03.036072+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/order-snapshot-locale.test.ts

## Purpose
Integration test verifying that an order line snapshot freezes the **buyer's** stored language (`user.locale`) at the moment it is embedded. The request's or caller's locale and the reader's locale are not used, and the snapshot is never re-resolved later. It sits at the top level of `tests/` rather than under a module because it spans `orders`/`cart` (order creation) and `locales` (translation rows). It mirrors the read-path reasoning of `translation-resolution.test.ts`.

## Key elements
- `FALLBACK` (`'en'`): the fallback locale assumed in every environment this suite runs in (see `.env-example`).
- `givenTranslation(productId, locale, fields)`: helper that stores a product translation through `translationRepository.upsertEntityLocale`. It uses source `'human'`, and passes the `'digest'` argument only when the locale isn't the fallback.
- `setupTestDb()` and `beforeEach(seedStartingRates)`: set up the test DB and seed tax rates before each test.
- `describe` "orderService.create ...":
  - Admin-created order for an Italian buyer, with the caller's locale set to `en`. The item's `locale` is `it` and the title and description are the Italian translation. The product `_id` is preserved: `resolveSnapshotProducts` merges through `.toObject()`, not `.toJSON()`.
  - A buyer saved as `pt-br` is normalized to `pt-BR`. The `PT-br` locale and the `pt-BR` translation row both resolve, and the item is frozen under `pt-BR`.
  - With no translation, the item falls back to the source text (`Dog Bed`) but is still tagged with the buyer's locale (`it`).
- `describe` "cartService.orderConfirm ...": the cart flow (set item, set `pickup` shipping, confirm) freezes the Italian title and `locale: 'it'`. It also preserves the product `_id`.

## Relationships
- Exercises `orderService` (`@modules/orders`) and `cartService` (`@modules/cart`). It also uses `cartRepository` from `cart/repository` to set the shipping method when preparing the cart.
- Uses `translationRepository` from `locales/repository` to seed translations, and `givenLocale` from the locales factories to register locales.
- Uses the users, products, addresses (`giveAddress`) and tax-rules (`seedStartingRates`) factories to build fixtures.
- Test support: `@tests/http` (side-effect import), `setupTestDb`, `testCallerContext` and `callerContextAs('admin')` from `callers`, and `asSuccess` from `response` to unwrap results.

## Notes
- Each `orderService.create` test passes a caller locale of `en` through `callerContextAs('admin')`. The caller's locale is meant to be the wrong answer, so a regression that lets it win would fail the assertions.
- Locale tags are case-insensitive on input (`pt-br`, `PT-br`) and are stored and frozen in canonical form (`pt-BR`).
