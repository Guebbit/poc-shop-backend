---
source: src/modules/orders/tests/unit/snapshot.test.ts
source_sha256: 12e0cb8044989e2f6cf67af5c56fe2e061548fc78fca2bdefa3aae1671f8caee
context_sha256: c7b00b63e4708653d272c47b53db525793f082870597aa47445493d017fb7295
generated_at: 2026-12-19T11:49:52.470260+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/unit/snapshot.test.ts

## Purpose
Unit tests for `resolveSnapshotProducts`, the function that resolves products into the buyer's language before an order line snapshot is frozen and embedded. A fake `TranslationPort` replaces `@modules/locales`, so the tests run without a database. They cover the fallback-chain wiring, binding to the explicit locale, and preservation of the product's `_id`.

## Key elements
- `fakePort(overrides)`: builds a `TranslationPort` double. Every method is a `jest.fn()` with an empty default (`resolve` and `readAll` return empty Maps, `canPreviewDrafts` returns `false`). Individual tests override methods as needed.
- `afterEach(() => registerTranslationPort(undefined))`: unregisters the port after each test so state doesn't leak between tests.
- Test cases in `describe('resolveSnapshotProducts')`:
  - Overlays resolved fields (e.g. `title`) onto the product, keyed by its own id, and leaves other fields such as `price` untouched.
  - Calls `resolve` with `'product'`, the product ids as strings, and the full locale chain `['it-CH', 'it', 'en']`, plus `undefined` as the fourth argument.
  - Returns a product unchanged, but still returned, when the port has no translation for it.
  - Uses the locale passed as an argument rather than the ambient one. Inside `runWithLocale('en', ...)` (imported dynamically from `@infrastructure/i18n`), calling with `'it'` produces the chain `['it', 'en']`.
  - Keeps the product's original `Types.ObjectId` `_id` (same instance, not a new one).

## Relationships
- `src/modules/orders/services/snapshot.ts`: the code under test. The tests import `resolveSnapshotProducts` from it.
- `src/kernel/translation.ts`: provides the `TranslationPort` type and `registerTranslationPort`. The tests use it to inject the fake port and to reset it.

## Notes
- The inputs are plain objects. The file's header says plain input is the function's own contract, so there is no test for hydrated documents.
- The ambient-locale test exists because order creation resolves the buyer's locale, which can differ from the request's own locale.
