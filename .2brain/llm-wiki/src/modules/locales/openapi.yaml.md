---
source: src/modules/locales/openapi.yaml
source_sha256: 5d96cb2ebc76ae97f08cb81f3a10f98ad7b1f18b7bac3a0115a5fdc29d175214
context_sha256: 3402e81406301624ff24af197b2a52a0365769100ae476a797a7dd6a58128b71
generated_at: 2026-12-19T11:35:06.287627+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the `locales` module. It defines the module's HTTP operations, its error codes (`x-error-codes`), and the design rules behind the two-tier translation model. Its prose descriptions are the main explanation of how languages, apps, dictionaries and entries relate.

## Key elements
- **`x-error-codes`**: the module's error catalogue, each with an HTTP status.
  - 404: `LOCALE_LANGUAGE_NOT_FOUND`, `LOCALE_ENTITY_TYPE_UNKNOWN`, `LOCALE_ENTITY_NOT_FOUND`.
  - 409: `LOCALE_LANGUAGE_EXISTS`, `LOCALE_LANGUAGE_IS_FALLBACK`, `LOCALE_LANGUAGE_ALREADY_ACTIVE`, `LOCALE_LANGUAGE_ALREADY_INACTIVE`, `LOCALE_ENTRY_KEY_EXISTS`, `LOCALE_ENTRY_KEY_COLLISION`.
  - 422: `LOCALE_ENTRY_KEY_INVALID`, `LOCALE_APP_UNKNOWN`.
- **Tag `Locales`** (`x-family: Core`): groups every operation in the module.
- **`GET /locales`** (`listLocales`): the public, unauthenticated, cacheable (`x-cache: revalidate`), unpaged list of languages.
  - Each row reports `apps` (which apps have words in the language) and `active`.
  - Admins also see registered languages that are switched off.
  - Each row carries `actions` flags, which are only set for callers holding `display:Locale`.
  - Returns `LocaleCapabilities`.
- **`POST /locales`** (`createLocale`): registers a language in the dynamic tier.
  - Requires `create:Locale` via bearer or API key.
  - Takes `CreateLocaleRequest` and returns `Language` with a `Location` header.
  - Can return 409 `LOCALE_LANGUAGE_EXISTS`.
  - `x-versioned: [post]` adds `ETag` and `Content-Location` to 2xx answers.
- **`GET /locales/apps`** (`listLocaleApps`): the configured translation apps. Public and cacheable. Each app has a `kind` of `backend` or `frontend`. Returns `LocaleApps`.
- **`GET /locales/{locale}/dictionary`**: the API's own deployed-file dictionary (tier 1), for clients that get no response at all.
- Further operations, including `messages` and the admin entry routes, are referenced in the descriptions. The visible excerpt does not define them.
- References `#/components/schemas/*` (`LocaleCapabilities`, `CreateLocaleRequest`, `Language`, `LocaleApps`) and shared responses and headers (`Unauthorized`, `Forbidden`, `Conflict`, `ValidationError`, `Location`) from the shared root contract.

## Relationships
- **`authorization.yaml`**: the neighbor in the same module. The permission strings used in `security` (such as `create:Locale`, and `display:Locale` in the descriptions) are the ones this file's operations require.
- **`module.ts`**: the module's code entry point. Its handlers implement the operations declared here and raise the `LOCALE_*` error codes.

## Notes
- **Two tiers that never merge.**
  - Tier 1 is the API's own copy: files under `shared/locales/` and `src/modules/*/locales/`, loaded into i18next at boot and served by `/dictionary`. It is deploy-edited only, so it still works when the database is down. Staff overrides reach `t()` through `src/infrastructure/i18n/overrides.ts`, but not the dictionary route.
  - Tier 2 is the client's copy: MongoDB rows edited through admin routes and served by `/messages`. Nothing in the request path reads it.
- **Apps are separate keyspaces.** Stored rows are identified by (language, app, key). The apps `demo-be` and `demo-fe` are examples, and the ids are configuration, not an enum in this file.
- **`messages` and `entries` mean different things.** `messages` is the built dictionary: public, read-only, nested. `entries` are the rows: admin, CRUD, flat, paginated.
- **Naming.** The path parameter is `{locale}`, while the stored field is `tag`. They are the same value.
- **Language selection.** One language is chosen per request from all active languages. A registered language with no deployed file is still served, but the API's own messages fall back to the default language one at a time.
- **Fallback language.** It cannot be deactivated or deleted (`LOCALE_LANGUAGE_IS_FALLBACK`).
- **Security.** `GET /locales` accepts anonymous or bearer callers (`security: [{}, {bearerAuth: []}]`). Admin callers get `private, no-cache`, while public callers get `public, no-cache`.
