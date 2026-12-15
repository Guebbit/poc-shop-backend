---
source: src/modules/locales/openapi.yaml
source_sha256: 5d96cb2ebc76ae97f08cb81f3a10f98ad7b1f18b7bac3a0115a5fdc29d175214
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T12:53:07.579365+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the `locales` module. It defines the module's error codes, its `Locales` tag, and its HTTP paths for supported languages, apps, dictionaries, messages and entries. Its header comments also explain how the module's two translation tiers work.

## Key elements
- **`x-error-codes`**: the module's error codes with HTTP status and description:
  - Language: `LOCALE_LANGUAGE_NOT_FOUND` (404), `LOCALE_LANGUAGE_EXISTS` (409), `LOCALE_LANGUAGE_IS_FALLBACK` (409), `LOCALE_LANGUAGE_ALREADY_ACTIVE` (409), `LOCALE_LANGUAGE_ALREADY_INACTIVE` (409).
  - Entry: `LOCALE_ENTRY_KEY_EXISTS` (409), `LOCALE_ENTRY_KEY_COLLISION` (409), `LOCALE_ENTRY_KEY_INVALID` (422).
  - Other: `LOCALE_APP_UNKNOWN` (422), `LOCALE_ENTITY_TYPE_UNKNOWN` (404), `LOCALE_ENTITY_NOT_FOUND` (404).
- **`tags`**: one tag, `Locales`, with `x-family: Core`.
- **`GET /locales`** (`listLocales`): the public, revalidating (`x-cache: revalidate`) manifest of languages.
  - Each language reports `active` and `apps`, which says which apps have words in it.
  - Admins also see registered languages that are switched off.
  - Each row has `actions` flags. Only a caller holding `display:Locale` gets any set to `true`.
  - The response is unpaged and uses `LocaleCapabilities`.
  - Security is anonymous or bearer.
- **`POST /locales`** (`createLocale`): registers a language in the dynamic tier. It needs `create:Locale` via bearer or API key. It returns 201 with `Language` and a `Location` header, and can fail with `LOCALE_LANGUAGE_EXISTS`. It is marked `x-versioned: [post]`, so the bundler adds `ETag` and `Content-Location` to its 2xx answers.
- **`GET /locales/apps`** (`listLocaleApps`): public, cacheable, unpaged list of configured apps (`LocaleApps`). Each app has a `kind` of `backend` or `frontend`. The ids come from configuration.
- **`GET /locales/{locale}/dictionary`**: the API's own deployed-file dictionary (tier 1). It is meant for clients that get no response at all and must render copy themselves.
- Further paths are not covered here because the visible content stops partway through the dictionary route. The `messages` route and the admin entry routes are referred to in descriptions.
- **Schemas referenced**: `LocaleCapabilities`, `CreateLocaleRequest`, `Language`, `LocaleApps`, defined in `#/components/schemas`.

## Relationships
- No dependency-graph neighbors are listed, so no file-level interactions are documented here.
- The operations `$ref` shared responses (`Unauthorized`, `Forbidden`, `Conflict`, `ValidationError`) and the `Location` header from a shared root contract.

## Notes
- **Two tiers that never merge:**
  - Tier 1 is the API's own copy, from deployed files loaded into i18next. It backs `t()` and `GET /locales/{locale}/dictionary`.
  - Tier 2 is the client's copy, stored as MongoDB rows, edited through admin routes and served by `GET /locales/{locale}/messages`.
  - Nothing in the request path reads tier 2, so a database failure can only affect that one endpoint.
  - Staff overrides do reach `t()`, because an i18n overrides step merges them over the files. Only the dictionary route is files-only.
- **One language per request:** it is chosen from all languages that are switched on. This drives translated text, search, `Content-Language` and the language a signup saves. A language registered without a deployed file is served, but the API's own messages fall back to the default language one at a time.
- **Apps:** a stored row is identified by (language, app, key). The app ids, for example `demo-be` and `demo-fe`, are configuration, not an enum in this file.
- **Naming:** `messages` is the built, nested, read-only dictionary. `entries` are the flat, paginated admin CRUD rows.
- **`{locale}` and `tag`:** the path parameter `{locale}` and the stored field `tag` hold the same value.
- **Visibility:** `active: false` stops visitors from selecting a language but doesn't hide it from the manifest when a deployed file exists. Languages that are registered but switched off are shown only to admins.
