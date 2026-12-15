---
source: tests/unit/kernel/locale-preview.test.ts
source_sha256: dd124321456525a5f54408be8eeb68fed7c822f824c4ea116795f0eb58749e37
context_sha256: 30b9c8697e5e8aeb117eeab3f81d63453a2046965e1171a926c7bb179d1edaaa
generated_at: 2026-12-14T16:33:00.293264+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/locale-preview.test.ts

## Purpose
Unit tests for the `previewDraftLanguage` middleware in `src/kernel/middlewares/locale-preview.ts`. The middleware should re-bind a request to a draft (switched-off) language only when the caller's first `Accept-Language` choice is a draft language and the translation port says the caller may read drafts. In every other case, the live locale chosen earlier by `attachLocale` must be left alone.

## Key elements
- `STAFF`: a stub `Caller` (`{ id: 'staff' }`). The port double only approves this exact object.
- `portAllowing(allowed)`: builds a stub `TranslationPort` whose `canPreviewDrafts(caller)` returns `allowed && caller === STAFF`.
- `run(ranges, caller = STAFF)`: builds stub `Request` and `Response` objects and calls the middleware. The request starts with `locale: 'en'`, and `acceptsLanguages()` returns `ranges`. The response records headers set through `set()` in lowercase-keyed form. A `next` callback captures `getLocaleContext()`. It returns `{ request, response, headers, inside }`. Passing `null` as the caller makes the request anonymous.
- `beforeEach`/`afterEach`: set served languages to live `['fr']` and draft `['de']`, and register a port that allows previews. They reset afterwards with `registerTranslationPort(undefined)` and `resetServedLanguages()`.
- Test cases:
  - **Re-bind:** `['de','en']` sets `request.locale` to `de`, `Content-Language: de` and `Cache-Control: private, no-store`. `isDraftPreview(response)` becomes true, and the locale context seen inside `next` is `{ locale: 'de', preview: true }`.
  - **No-op table** (`it.each`): none of these change the locale, set `Content-Language`, mark a preview, or set `preview` in the context:
    - a draft behind a live language (`['fr','de']`)
    - a wildcard (`['*']`)
    - no header (`[]`)
    - a live language (`['fr']`)
    - a regional tag of the draft (`['de-AT']`)
  - **Anonymous caller:** no re-bind.
  - **Caller who may not read drafts:** no re-bind.
  - **No translation port registered** (locales uninstalled): no re-bind.

## Relationships
- Tests `previewDraftLanguage` from `src/kernel/middlewares/locale-preview.ts`.
- Uses `registerTranslationPort` and the `TranslationPort` type from `src/kernel/translation.ts` to install or remove the port double.
- Uses `setServedLanguages`, `resetServedLanguages` and `getLocaleContext` from `src/infrastructure/i18n` (the index, which re-exports the `context.ts` and `served.ts` modules) to configure which languages are live or draft and to read the locale context active during `next`.
- Uses `isDraftPreview` from `src/infrastructure/http/middlewares/cache.ts` to check whether the response was marked as a draft preview.
- Uses the `Caller` type from `@types` (`src/types`).
- Uses `asStub` from `tests/support/stub.ts` to build partial Express and domain objects.

## Notes
- Only the first `Accept-Language` range matters. A draft listed after a live language is ignored, and a regional tag like `de-AT` does not match the `de` draft.
- The `run()` helper checks the context inside `next`, which proves the draft locale is bound for downstream handlers and not just set on the request.
- The tests expect that when a draft preview applies, the middleware sets `Cache-Control: private, no-store`, so previews are not cached.
