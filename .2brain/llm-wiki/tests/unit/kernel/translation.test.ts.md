---
source: tests/unit/kernel/translation.test.ts
source_sha256: f7c9c515d167f362a912768e0dbf1f03dfc3107495a8a3afc4b0c0a8c29d12da
context_sha256: 3536633dcd82b25774c3da6c90e1ab1f6fb27b27492bb380baf626d4297fea40
generated_at: 2026-12-14T16:33:55.450581+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/translation.test.ts

## Purpose
Unit tests for the kernel translation port (`@kernel/translation`): register, resolve, remove, search, plan, write and read operations, plus `applyTranslations`, the overlay a read path applies to an already wire-shaped page. The tests mainly check that an unregistered port is a safe, ordinary state. Code that never imports `modules/locales` must not throw when resolving a product's title. The file mirrors `overrides.test.ts` in spirit.

`localeCandidatesFor` is deliberately not tested here. Its cases are in `tests/unit/infrastructure/i18n/catalog.test.ts`, because they are pure locale-chain logic with no port.

## Key elements
- `fakePort(overrides)`: builds a `TranslationPort` double. Every method is a `jest.fn()` with an empty default, and `canPreviewDrafts` returns `false`. Tests override individual methods.
- `afterEach`: calls `registerTranslationPort(undefined)` to reset the port between tests.
- `resolveTranslations` tests:
  - Return an empty map with no port, or for an empty batch (the port is not called).
  - Delegate to the port with exactly the arguments given.
  - A second registration replaces the first.
- `removeTranslations` tests:
  - Return `0` with no port, or for an empty list.
  - Return the port's count.
  - Pass the caller's `ClientSession` through to the port.
- `searchTranslatedEntityIds` tests: return `[]` with no port, and otherwise delegate to the port.
- `planTranslations` tests (with `NODE_FALLBACK_LOCALE` set to `en`):
  - An empty batch plans nothing.
  - With no port, a non-default locale returns a 422 error whose `details` is `{ field: <locale> }`.
  - With no port, the default locale returns a 422 whose message mentions "default language", for both an upsert and a delete (`null`).
  - Delegation to the port.
- `isTranslationAvailable` and `isTranslationPlan`: availability is `false` until a port is registered. `isTranslationPlan` is used to narrow plan results from error results.
- `writeTranslations` tests: a no-op when no port is registered. Otherwise they delegate, passing the plan, the translator id and the optional session.
- `readAllTranslations` and `readServedTranslations` tests: an empty map when no port is registered. Otherwise each delegates to its own port method, and the served read must not call `readAll`.
- `applyTranslations` tests:
  - Return the items unchanged for an empty batch or when no port is registered.
  - Overlay resolved fields onto items matched by `id`, under `runWithLocale`.
  - Leave an item with no matching row as the same object reference.
  - Resolve against the ambient locale, the base locale and the fallback locale. This test is cut off in the visible content.

## Relationships
- `src/kernel/translation.ts`: the module under test. It supplies all the functions and the `TranslationPort` type.
- `src/infrastructure/i18n` (`index.ts`, with `context.ts` and `served.ts` as related files): the test imports `runWithLocale`, `runWithLocaleContext`, `createPreviewContext`, `setServedLanguages` and `resetServedLanguages` from it. These set the ambient locale, preview and served-language state for `applyTranslations`.
- `tests/support/stub.ts`: `asStub` creates a fake `ClientSession`.
- `tests/support/environment.ts`: `setEnvironment` sets `NODE_FALLBACK_LOCALE`.

## Notes
- Unregistered-port behaviour is the main contract. Reads return empty values, `removeTranslations` returns `0`, and `planTranslations` returns 422 errors.
- Several tests assert that the port is called with exactly the arguments given, including a trailing `undefined` when no session is passed.
- Empty batches short-circuit before the port is called.
