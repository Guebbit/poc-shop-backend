---
source: src/modules/orders/tests/unit/snapshot.test.ts
source_sha256: 9effbcca3315f1524cb530d087a84e727518a396c07188f574448ce1cda53cb5
context_sha256: 9e44ec8925786dc59d13d67f9d7a2c131afaeed66f6999727321bdd3f3b8b584
generated_at: 2026-12-14T13:35:43.999175+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/unit/snapshot.test.ts

## Purpose
Unit tests for the order-line snapshot logic in `src/modules/orders/services/snapshot.ts`: `resolveSnapshotProducts` (buyer-language resolution) and `freezeOrderLines` (freezing product fields onto order lines). A fake `TranslationPort` replaces `@modules/locales`, so the tests need no database. Inputs are assumed to be plain objects already, so hydrated documents are not tested.

## Key elements
- `fakePort(overrides)`: builds a `TranslationPort` double with jest-mocked methods (`resolve`, `removeAll`, `search`, `plan`, `write`, `readAll`, `readServed`, `canPreviewDrafts`). Each test can override individual methods.
- `afterEach(() => registerTranslationPort(undefined))`: unregisters the port after every test. The `freezeOrderLines` block repeats this.
- `describe('resolveSnapshotProducts')` covers:
  - Resolved fields are overlaid onto the product, keyed by its own id.
  - The port is asked for the full fallback chain, e.g. `['it-CH', 'it', 'en']`.
  - A product with no translation row is returned unchanged.
  - The explicit locale argument is used even when `runWithLocale('en', …)` (from `@infrastructure/i18n`) sets a different ambient locale.
  - The product's own `ObjectId` `_id` is preserved, not replaced.
- `describe('freezeOrderLines — the VAT rate')` covers:
  - An absent `taxClass` resolves to `NODE_VAT_RATE_DEFAULT` (0.22).
  - `'reduced'` resolves to `NODE_VAT_RATE_REDUCED` (0.1).
  - `weight`, `sku` and `rateType` are frozen onto the line, and each stays `undefined` when the product has none.
  - `rateType` is carried as-is, unlike `taxClass`, which is resolved to `taxRate` and then dropped.
  - `taxClass` never appears on the frozen product.
  - Nested preorder block: a future `releaseDate` freezes `preorder: true` plus the date. A past or missing date leaves `preorder` undefined.

## Relationships
- `src/modules/orders/services/snapshot.ts`: the code under test (`resolveSnapshotProducts`, `freezeOrderLines`).
- `src/kernel/translation.ts`: supplies the `TranslationPort` type and `registerTranslationPort`. The tests register the fake port there and clear it after each test.
- `tests/support/environment.ts`: imported as `@tests/environment`. `setEnvironment` sets the VAT rate env vars.

## Notes
- The expected `resolve` call shape is `('product', [ids], [localeChain], undefined)`.
- `freezeOrderLines` takes `(locale, products, quantities)`. The tests pass quantities as `[1]` or `[1, 1]`.
- Some tests return promise chains with `.then` instead of using `async/await`.
- The VAT tests call `setEnvironment` with no visible reset. Whether it is restored between tests depends on `tests/support/environment.ts`, which isn't shown here.
