---
source: src/modules/products/tests/integration/no-translation-provider.test.ts
source_sha256: 8d55f1a93354941824094cbb187a083a2dc78d51978f07f05ee775750b5b0e2c
context_sha256: 71f3cd834349b1ad84e1ce103c0e5c156ee400bf5db345632a44af0278bb34eb
generated_at: 2026-12-14T13:56:22.242025+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/no-translation-provider.test.ts

## Purpose
Integration suite for the `products` module with the `locales` module absent. It clears the translation port before every test, so it checks the behaviour a deployment sees when `locales` is uninstalled. The default language still writes and reads. Any translation request returns a field-named 422, not a 500 from a missing port. The fallback in `src/kernel/translation.ts` handles that case.

## Key elements
- `setupTestDb()` — sets up the test database for the suite.
- `beforeEach(() => registerTranslationPort(undefined))` — removes any translation provider for each test. This is explicit and does not rely on module isolation.
- `productService.create` tests:
  - A default-language-only create succeeds and returns the title.
  - A create with `translations: { it: ... }` fails with status 422 and `errors[0].details.field === 'translations.it'`.
- `productService.updateById` tests (`it.each` over `it` and `en`) — a PATCH with `translations.<locale>` is refused with a 422 whose field is `translations.<locale>`. This applies even to the default language `en`.
- `productService.getByIdForCaller` test — an admin caller gets `source` equal to the product's own `title` and `description`, and `translations` equal to `{}`.
- `productService.getById` test — reading under `runWithLocale('it', ...)` still returns the original title (`'Bookshelf'`).

## Relationships
- `@kernel/translation` (`src/kernel/translation.ts`) — supplies `registerTranslationPort`, which this file uses to remove the provider. Its fallback produces the 422 behaviour under test.
- `src/modules/products/services/index.ts` — supplies `productService`, the unit under test (`create`, `updateById`, `getByIdForCaller`, `getById`, `zodProductCreateSchema`).
- `src/modules/products/tests/factories.ts` — `createProduct` seeds products for the update and read tests.
- `tests/support/setup-test-db.ts` — `setupTestDb` provides the database lifecycle.
- `tests/support/callers.ts` — `testCallerContext` and `callerContextAs('admin')` supply the caller contexts.
- `src/infrastructure/i18n/index.ts` (and its `context.ts`) — `runWithLocale` sets the requested language for the `getById` test.
- `src/infrastructure/http/response.ts` — the `ResponseSuccess` and `ResponseReject` types, used to cast results.
- `src/modules/products/model.ts` — the `ProductDocument` type, used for casting.

## Notes
- The test names for `updateById` mention `%s, %s`, but the callback only takes `locale`. The description column is only used in the title.
- The suite never calls `registerModules`, so no module installs a translation port.
