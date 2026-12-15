---
source: tests/contract/product-write.test.ts
source_sha256: 0a7fb672d95742ff73bf9a62760fc3f94bdefc5bba1abc7f86772adc661566de
context_sha256: 918d0b2578d6bc503a3f52e4905d8382cec8d8c8d3220af0e9518e0378d42f94
generated_at: 2026-12-14T15:19:09.165700+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/product-write.test.ts

## Purpose
Contract tests for the multilingual product write surface over real HTTP: `POST /products`, `PUT /products/{id}`, `PATCH /products/{id}`, and the `translations` map and `source` of `GET /products/{id}`. It sits at the top level of `tests/` rather than under `src/modules/products/tests/` because the routes need a real `locales` collection row, which `products` may only reach through the `src/kernel/translation.ts` port.

## Key elements
- `setupTestDb()` — sets up the test database for the suite.
- `fieldPriceMin()` / `titleTooShort()` — build the expected English validation messages via `translator('en')`. `titleTooShort` uses the `validation.too-small-string` key with `minimum: '5'`. `fieldPriceMin` uses `validation.invalid-format` with the price attribute.
- `FALLBACK = 'en'` — the default language. A `beforeEach` calls `givenLocale(FALLBACK)` to create its locale row.
- `describe('POST /products')` — covers these cases:
  - Creating with a title and description returns 201.
  - A 4-character title is rejected with 422, and the error details name the `title` field.
  - A JSON-number, over-precision or non-decimal price is rejected with 422.
  - A price such as `'10.5'` is answered as `'10.50'`.
  - A null locale or null `imageUrl` is rejected, since a create has nothing to clear.
  - A product created without a description stores none and returns none.
  - A missing title is rejected with 422, because the default language needs its own words.
  - An entry or null for the default language inside `translations` is rejected.
  - A new product starts with zero stock; a later `/inventory/levels/{id}/receive` call gives it its opening count and one `receive` movement.
  - An `onHand` field in the create body is rejected.
- `describe('PUT /products/{id}')` — covers these cases:
  - A full replacement returns 200 with the new price and title.
  - Omitting `releaseDate` clears it, which ends a preorder.
  - Omitting `allowBackorder` or `noWithdrawal` returns 422, since a PUT body is the whole resource and these fields have no cleared state.
  - A PUT body missing a required field is rejected.
  - The visible portion of the file ends partway through this block.

## Relationships
- `@tests/contract` is imported for its side effects only (the contract-matching setup).
- `@tests/http` provides `api()`, `authenticateAs` and `authenticateAsRole`. Its import boots the real app, which registers every enabled module's `translatables`.
- `@tests/setup-test-db` provides `setupTestDb`.
- `@modules/products/tests/factories` provides `createProduct` and `productRepository`. The repository is used to check stored state directly, for example that no description or `releaseDate` is persisted.
- `@modules/locales/tests/factories` provides `givenLocale`, which creates the locale rows the routes need.
- `@infrastructure/i18n` provides `translator`, used to build the expected error messages.
- `@kernel/outbox` provides `settleOutboxNudges`, awaited before reading inventory after a create.
- `@tests/replay` provides `sendTwice` and `@tests/credentials` provides `credentialHolding`. Neither is used in the visible portion.

## Notes
- Most tests authenticate as `editor` via `authenticateAsRole`. The stock test uses `admin` via `authenticateAs`, because reading the ledger needs `read:StockLevel`.
- The `receive` call in the stock test sets `Idempotency-Key` twice, first to a random UUID and then to `'opening-count-1'`.
- Expected error text comes from the shipped English copy, so changes to the translation strings affect these assertions.
- `en` is assumed to be the default language in every environment this suite runs in (see `.env-example`).
