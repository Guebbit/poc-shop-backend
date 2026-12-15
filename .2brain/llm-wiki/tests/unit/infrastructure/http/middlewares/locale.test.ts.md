---
source: tests/unit/infrastructure/http/middlewares/locale.test.ts
source_sha256: 66e1a52634aafd879677862a6f5b6262a1031bfa8aeeb8eabfa0878093f5af4b
context_sha256: d9009fe65ac3180c2c32c7892b0041d18951577b583f4af1a560a2a2e8172133
generated_at: 2026-12-14T16:21:40.352208+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/locale.test.ts

## Purpose
Unit tests for the `attachLocale` Express middleware (`src/infrastructure/http/middlewares/locale.ts`). They pin down the four things it does: negotiating a locale from `Accept-Language` onto the request, running `next` inside the locale context (so ambient `t()` works downstream), setting `Content-Language` to the locale actually served, and appending `Vary: Accept-Language`. The file also covers negotiation against the "served languages" set and language-neutral read detection.

## Key elements
- **`makeRequest(acceptLanguage?)`**: builds a request via `Object.create(express.request)`, so `acceptsLanguages` is Express's real implementation (`accepts`/`negotiator`) rather than a hand-rolled stand-in. Wrapped with `asStub`.
- **`makeResponse()`**: a stub response with `set` and `vary` as `jest.fn()` mocks.
- **`negotiate(header)`**: runs `attachLocale` and returns `request.locale`.
- **`getOf(path, method = 'GET')`**: builds an Italian request with `method` and `path` shadowed using `Object.defineProperties`. This is needed because `path` is a getter on Express's request prototype.
- **`describe('attachLocale')`**:
  - `request.locale` and `request.t` are set.
  - `next` runs inside the context, checked via `getCurrentLocale()` and `getLocaleContext()` inside `next`.
  - No context is left behind after the chain returns.
  - `Content-Language` reflects the locale actually served (fallback for unserved tags such as `zz`).
  - `response.vary` is called with `Accept-Language`.
  - A malformed header does not throw.
  - `next` is called exactly once.
  - Table-driven resolution: `it`, `IT`, `it-CH` → `it`; `en-GB` → `en`.
  - Highest q-weight wins over header order.
  - `q=0` entries are ignored.
- **`describe('behaviour deltas from the hand-rolled parser')`**: an unparseable q-weight (`it;q=banana`) drops the tag and falls back. A bare `*` resolves to `getFallbackLocale()`.
- **`describe('attachLocale against the served languages')`**: uses `setServedLanguages(add, off)` and `resetServedLanguages()` in `afterEach`.
  - A registered language with no deployed file is picked once switched on (`es`).
  - `Content-Language` is `es` in that case.
  - Switched-off languages fall back, whether registered (`es`) or deployed (`it`).
  - An unregistered language (`de`) falls back.
  - A regional tag (`es-MX`) matches `es`.
  - A switched-off first choice is skipped for the next-ranked one.
  - Before any refresh lands, exactly the deployed files are served.
- **`describe('a language-neutral read')`**: uses `setLanguageNeutralReads([...])` in `beforeAll` and resets it to `[]` in `afterAll`. It tests `isLanguageNeutral`:
  - Declared paths are recognised, including `{locale}` templates and a trailing slash.
  - Non-neutral paths such as `/notes` are not.
  - A write (`PUT`) to a neutral path is not neutral.
  - `HEAD` is treated like `GET`.
  - `labelNeutralRefusal` is imported; the visible part of the file ends partway into a test about the response headers on a success, so its tests are not shown here.

## Relationships
- **`src/infrastructure/http/middlewares/locale.ts`**: the code under test (`attachLocale`, `isLanguageNeutral`, `labelNeutralRefusal`, `setLanguageNeutralReads`).
- **`src/infrastructure/i18n/index.ts`**: the barrel the tests import from for `getCurrentLocale`, `getFallbackLocale`, `getLocaleContext`, `listServedLocales`, `setServedLanguages` and `resetServedLanguages`. The context and served-language behaviour asserted here is implemented in `context.ts` and `served.ts`, and `catalog.ts` is a related i18n module. These are reached through the barrel rather than imported directly.
- **`tests/support/stub.ts`**: provides `asStub` (imported as `@tests/stub`) for typing partial request and response objects.

## Notes
- The ambient-`t` test only passes if `next` runs inside `runWithLocaleContext`. Hoisting `next()` out would leave `request.t` correct while ambient `t()` silently falls back to English.
- `Vary` is asserted through `response.vary`, not `set`, because `vary` appends and keeps CORS's `Vary: Origin`.
- The `behaviour deltas` tests document deliberate differences from the old hand-rolled `negotiateLocale`, not regressions. The comments say `attachLocale` orders the fallback first so that `*` still resolves to the fallback.
- Tests that change served languages must reset them in `afterEach` to avoid leaking state across tests.
