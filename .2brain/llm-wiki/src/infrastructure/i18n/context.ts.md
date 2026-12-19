---
source: src/infrastructure/i18n/context.ts
source_sha256: 2f36c7d46922b568cff65373b3bb787b3e924839662bc8b60a8075bdd6cf13f7
context_sha256: 1421861778d7e692a0023f88738f67cac42c133f4f6f7cf68738a56b14cbdaf9
generated_at: 2026-12-19T11:02:56.346633+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/context.ts

## Purpose
Provides request-scoped translation. `i18next`'s default export is a single global instance with one active language, so overlapping requests in different languages would interleave. This file binds a `t` per language with `getFixedT` and carries it down the request's async chain with `AsyncLocalStorage`. Work outside that chain (queues, boot-time callbacks) must bind a locale explicitly with `runWithLocale`.

## Key elements
- `LocaleContext` is the interface for what a request carries.
  - `locale` is the BCP-47 locale.
  - `t` is a `TFunction` bound to that locale.
  - `preview?: true` is set only by a staff draft preview. It marks `locale` as a switched-off language whose translated text may be read.
- `translator(locale)` returns a `t` bound to one language. It touches no global and no ambient store. It uses `dictionaryLocaleFor(locale)`, so a language with no wording of its own falls back to the fallback language without logging a `supportedLngs` rejection. It is the primitive for callers that know the language but aren't on the request chain, such as `emails.ts` builders writing for a recipient.
- `createLocaleContext(locale)` builds a context. It resolves the locale through `servedLocaleFor`, so an unserved language becomes the fallback language. A regional tag follows its base language. A served language with no dictionary file keeps its own `locale`, and only its `t` falls back.
- `createPreviewContext(draftTag)` builds a draft-preview context. It keeps the draft tag as `locale` instead of folding it to the fallback, and sets `preview: true`. Its `t` still falls back.
- `runWithLocaleContext(context, callback)` runs `callback`, and everything it awaits, with `context` as the ambient locale.
- `runWithLocale(locale, callback)` is a convenience wrapper that creates the context from a locale string. It is meant for workers, jobs and tests.
- `getLocaleContext()` returns the ambient context, or `undefined` outside a request.
- `getCurrentLocale()` returns the ambient locale. If there is none, it returns `i18next.language`, then `getDefaultLocale()`.
- `t` is the ambient translate function. It uses the request's bound `t` if there is one, and the global `i18next.t` otherwise. It has the same signature as `i18next`'s `t`, so migrating means repointing the import.

## Relationships
- Imports `getDefaultLocale` from `./catalog`. It also imports `dictionaryLocaleFor`, `servedLocaleFor` and, per a doc comment, `draftLocaleFor` from `./served`.
- `docs/understand/i18n.md` is referenced by the module doc (`#one-language-per-request`).
- The HTTP-layer neighbors listed in the graph are `src/infrastructure/http/middlewares/locale.ts`, `src/infrastructure/http/errors.ts`, `src/infrastructure/http/response.ts`, `src/infrastructure/http/validation-messages.ts` and `src/app/error-handling.ts`, plus the other middlewares and `src/infrastructure/http/ids.ts`. This file's content shows none of their code, so the exact interactions can't be confirmed from here. The visible design implies that request code uses the ambient `t` and that something has to bind a context per request.

## Notes
- `locale` drives both the language that translated text is read in and the `Content-Language` value, so an unserved language never becomes `locale`. It folds to the fallback language instead.
- `preview` is set only by `createPreviewContext`. Per the doc comment, this means a worker or a snapshot can never preview.
- Outside any bound context, `t` uses the global `i18next.t`, which follows the instance's single active language.
