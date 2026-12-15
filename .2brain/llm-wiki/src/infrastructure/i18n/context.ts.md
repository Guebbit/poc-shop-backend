---
source: src/infrastructure/i18n/context.ts
source_sha256: 2f36c7d46922b568cff65373b3bb787b3e924839662bc8b60a8075bdd6cf13f7
context_sha256: eb1160513e97d6b2838a310e4e5f50c8e65c52bb3d631c85f5fb746de035ccaa
generated_at: 2026-12-14T11:07:01.507995+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/context.ts

## Purpose
Provides request-scoped translation. `i18next`'s default export is a single global instance with one active language, so overlapping requests in different languages would interleave. This file binds a `t` per language with `getFixedT` and carries it down the request's async chain with `AsyncLocalStorage`. Out-of-band work (queues, boot-time callbacks) is outside that chain and must bind a locale explicitly with `runWithLocale`.

## Key elements
- `LocaleContext` (interface): holds `locale` (BCP-47), a `t` bound to it, and an optional `preview?: true`. Only a staff draft preview sets `preview`, so a worker or snapshot can never preview.
- `translator(locale)`: returns a `t` bound to one language, with no global or ambient store involved. It uses `dictionaryLocaleFor`, so a language with no wording of its own (no deployed file, or switched off) is bound to the fallback language. This avoids `supportedLngs` rejections being logged on every call. Use it when the language is known but the caller is not on the request's async chain, for example email builders writing for a recipient.
- `createLocaleContext(locale)`: builds a `LocaleContext` after folding the locale through `servedLocaleFor`. An unserved language becomes the fallback language. A regional tag follows its base language. A served language with no dictionary file keeps its own `locale`, and only its `t` falls back.
- `createPreviewContext(draftTag)`: builds a preview context that keeps the draft tag as `locale` rather than folding it to the fallback. Its `t` still falls back. The tag must already have been accepted by `draftLocaleFor`.
- `runWithLocaleContext(context, callback)`: runs `callback`, and everything it awaits, with `context` as the ambient locale.
- `runWithLocale(locale, callback)`: convenience wrapper that creates a context from a locale string. Intended for workers, jobs and tests.
- `getLocaleContext()`: returns the ambient context, or `undefined` outside a request.
- `getCurrentLocale()`: returns the ambient locale, falling back to `i18next.language`, then to `getDefaultLocale()`.
- `t`: the ambient translate function. It uses the request's bound `t` if present and the global `i18next.t` otherwise. It has the same signature as `i18next`'s `t`, so switching an import to it is the whole migration.

## Relationships
- Imports `getDefaultLocale` from `./catalog` for the last-resort locale in `getCurrentLocale`.
- Imports `dictionaryLocaleFor` and `servedLocaleFor` from `./served`, a module that is not in the neighbor list above.
- Uses the `i18next` global instance both for `getFixedT` and as the fallback `t` and `language`.
- Is listed in the dependency graph alongside `./index` and the HTTP layer files `src/infrastructure/http/middlewares/locale.ts`, `src/infrastructure/http/response.ts`, `src/infrastructure/http/errors.ts`, `src/infrastructure/http/validation-messages.ts` and `src/app/error-handling.ts`. The file content does not show how they call it, only that they are related in the graph.

## Notes
- `locale` on a context decides both the language translated text is read in and what `Content-Language` says. For that reason `createLocaleContext` never lets an unserved language become `locale`.
- Outside any `runWithLocaleContext` scope, `t` and `getCurrentLocale` silently use the global i18next instance.
- The doc comments mention `emails.ts` builders as an example caller of `translator` and `draftLocaleFor` as the validator of preview tags; neither is imported here.
- Further background is in `docs/understand/i18n.md#one-language-per-request`.
