---
source: src/modules/locales/routes.ts
source_sha256: b9554e318012c020d724848b94ae4669a3b85d111736f24b9a4465b71365d54f
context_sha256: 0e7db93327ca52eafa92dc6a78a1436b4046d2b1c1d32ef8a59ab974db67ddd3
generated_at: 2026-12-14T12:53:40.114848+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/routes.ts

## Purpose
Express router for locale discovery and translation administration, mounted at `/locales`. Reads of languages and dictionaries are public, because an unauthenticated client needs a dictionary. Every write is permission-gated and invalidates the shared Redis cache by tag.

## Key elements
- `router`: the exported Express `Router`.
- `MANIFEST_TAG` (`locales:manifest`): cache tag for list-wide answers (the manifest and `/apps`). Every language write clears it.
- `localeTag(locale)`: builds `locale:<canonical>` using `canonicalLocale`, so `PT-br` and `pt-BR` share a tag.
- `languageTags(request)`: reads the `:locale` path param and returns its tag.
- `clearLanguage`: `invalidateCache` middleware that clears the path language's tag and the manifest.
- `clearCreatedLanguage`: the same for `POST /locales`. It takes the tag from the body via `bodyRecordOf` and clears only the manifest if the tag isn't a string.
- `messagesCache`: `setCache(HOUR_SECONDS)` for `/:locale/messages`, with `keyParameters: ['app']` because dictionaries are per app.
- `publicLocaleCache(tags)`: factory for the public-read caches. It uses `languageNeutral`, `browserRevalidate` and a `scopeKey` based on `hasAnonymousReadScope`.
- `manifestCache` and `languageCache`: `publicLocaleCache` instances tagged with the manifest tag and the per-language tags.

Routes:
- **Public reads:**
  - `GET /` (`getLocales`)
  - `GET /apps` (`getLocaleApps`)
  - `GET /:locale/messages` (`getLocaleMessages`)
  - `GET /:locale/dictionary` (`getLocaleDictionary`)
  - `GET /:locale` (`getLocale`)
- **Language writes:**
  - `POST /` requires `create:Locale`.
  - `PUT /:locale` and `PATCH /:locale` require `update:Locale`.
  - `POST /:locale/activate` and `POST /:locale/deactivate` require `update:Locale`.
  - `DELETE /:locale` requires `delete:Locale`.
- **Entries:**
  - `GET /:locale/entries`, `GET /:locale/apps/:app/entries` and `GET /:locale/apps/:app/entries/:entryId` require `update:Locale` and are uncached.
  - `POST /:locale/apps/:app/entries` requires `create:Locale`.
  - `PUT` and `PATCH` on `/:locale/apps/:app/entries` require `update:Locale`.
  - `PUT /:locale/apps/:app/entries/:entryId` requires `update:Locale`.
  - `DELETE /:locale/apps/:app/entries/:entryId` requires `delete:Locale`.
- **Entity translations** (`/translations/:entityType/:id`):
  - `GET` requires `read:Translation`.
  - `PUT` and `PATCH` require `update:Translation`.

## Relationships
- **Auth:** `@kernel/middlewares/authorizations` supplies `getAuth`, `isAuthOrCredential` and `requirePermission`. Writes chain all three. The public reads that need a caller (the list, a single language, and messages) use `getAuth` only.
- **Cache:** `@infrastructure/http/middlewares/cache` supplies `setCache`, `invalidateCache` and the `CacheTags` type. `@domain-primitives/time` supplies `HOUR_SECONDS` for the TTL.
- **Request and scope:** `@infrastructure/http/request` supplies `bodyRecordOf`. `@kernel/access/query` supplies `hasAnonymousReadScope`, which the cache `scopeKey` uses to tell staff callers from guests.
- **i18n:** `@infrastructure/i18n` supplies `canonicalLocale` for tag normalization. `locale-tag.ts` is a graph neighbor, but this file doesn't import it directly.
- **Controllers:** the handlers live in `./controllers/*`, for example `get-locales`, `get-locale-messages`, `get-locale-apps`, `post-locale-activation`, `delete-locale`, `get-locale-entries`, `delete-locale-entry` and `get-entity-translations`. The router only wires middleware and handlers.

## Notes
- **Route order matters.** `/apps` and `/:locale/messages` (and `/:locale/dictionary`) are declared before `/:locale`, so the wildcard doesn't match first.
- **Guards are spelled on each route**, not applied with a shared `router.use`.
- **`browserRevalidate`** makes browsers revalidate (a `304` when unchanged). Without it, an editor's save would clear Redis but leave a stale browser copy that looks like a failed save.
- **`scopeKey`** bypasses Redis for callers who aren't guest-equivalent, such as staff who can see inactive languages.
- **Editing reads are uncached on purpose.** They require `update:Locale`, not `read:Locale`, because every visitor holds the read key.
- **Entity translations** are not invalidated here. The service clears their cache tag, because the tag comes from the `translatables` registry per `entityType`, which this module doesn't know.
