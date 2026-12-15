---
source: src/modules/locales/tests/factories.ts
source_sha256: adcf025e7fe402a75a2f099448f7e73e5ac430363a92b4504ae36e1d91ee9bb0
context_sha256: 701047e40c0a5a0f30c4f752776f90eddf9d5148ca8d72429634fa1e1f7ffb33
generated_at: 2026-12-14T12:55:05.228319+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/factories.ts

## Purpose
Test helper that persists locales to the test database. The builder (`makeLocale`) lives in `src/modules/locales/factories.ts`. This file only saves what the builder returns through the repository.

## Key elements
- `givenLocale(tag, overrides?)` is the only export. It returns `Promise<LocaleDocument>`.
  - It builds a locale with `makeLocale({ tag, name: tag, nativeName: tag, ...overrides })` and saves it with `localeRepository.create`.
  - `name` and `nativeName` are both set to the BCP-47 tag, for tests that don't care about display names.
  - `overrides` is typed `{ active?: boolean }`, so a test can create a locale that exists but is inactive. This is how a test proves a disabled locale is skipped.

## Relationships
- `src/modules/locales/factories.ts` provides `makeLocale`, which builds the locale object.
- `src/modules/locales/repository.ts` provides `localeRepository`, whose `create` method writes to the database.
- `src/modules/locales/model.ts` provides the `LocaleDocument` type used in the return type.
- The locale integration tests (`manifest-visibility`, `translations-core`, `translations`) are likely callers. So are the product tests (`language-search`, `multipart-write`, `translation-search`, `upload-claim`, plus `src/modules/products/tests/contract/api.contract.test.ts`) and the top-level contract and integration tests (`product-write`, `request-contract`, `conditional-writes-core`, `conditional-writes`). All of them are graph neighbors, which suggests they seed locales through this helper.

## Notes
- Because `...overrides` is spread last, it wins over the tag-derived defaults. Its declared type only allows `active`, though.
- Use `makeLocale` from `src/modules/locales/factories.ts` when a test needs an unsaved locale. Use `givenLocale` when the locale must exist in the database.
