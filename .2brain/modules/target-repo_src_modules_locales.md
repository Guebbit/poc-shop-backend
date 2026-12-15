---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/modules/locales/
files: 58
updated: 2026-12-14T16:57:45.662634+00:00
---

# src/modules/locales/

## Purpose

The `locales` module handles language discovery and the translated copy behind it. It serves the list of supported languages, the per-language message dictionaries that clients download, and the admin endpoints for managing languages, entries and per-entity translations. It covers two tiers that never merge. Static languages are dictionary files deployed with the API. Dynamic languages and overrides are stored in MongoDB and reach `t()` only through an overlay that `@infrastructure/i18n` rebuilds off the request path. The request path never awaits the database.

## Key parts

- **Wiring and contract**
  - `module.ts` and `module.yaml` are the manifest. `module.ts` declares routes, config, message files and personal-data handling, and its `onRegistered` hook installs the kernel ports and builds the translatables lookup.
  - `routes.ts` mounts the router at `/locales`. Reads are public. Writes are permission-gated and invalidate the shared Redis cache by tag.
  - `openapi.yaml` is the HTTP contract.
  - `index.ts` is the barrel and the only surface sibling modules may import.
- **Controllers (`controllers/`)**
  - Thin HTTP adapters over `localeService`.
  - Reads: the manifest, single languages, dictionaries, client messages, entries, apps and entity translations.
  - Writes: create, update and delete for languages, entries and activation.
  - Bulk and entity-translation writes use separate PUT (replace) and PATCH (merge) controllers, so a flag can't silently empty a dictionary.
- **Services (`services/`)**
  - `index.ts` assembles everything into `localeService`.
  - `languages.ts` manages language rows and the shared "language not found" and unknown-app rules.
  - `entries.ts` handles paged reads, CRUD and bulk import, always scoped to one app.
  - `messages.ts` builds nested message trees for clients and for the API's own overlay.
  - `keys.ts` holds the pure key-validation rules.
  - `capabilities.ts` builds the manifest by merging the static and dynamic tiers.
  - `actions.ts` decides what a caller may do to a language.
  - `translations.ts` and `translatables.ts` handle per-entity translations through the `translatables` registry.
  - `overlay.ts` triggers the overlay refresh after writes.
- **Data (`model.ts`, `repository.ts`, `presenters.ts`, `factories.ts`)**
  - Mongoose schemas for languages, locale entries and per-entity translations.
  - Every write to `localeentries` goes through `repository.ts`, which bumps the language's `revision` in the same transaction. Clients use `revision` to decide when to re-download, and imports use it as the `If-Match` fence.
  - `presenters.ts` converts stored entries to the wire shape. `factories.ts` provides test and seed fixtures.
- **Configuration**
  - `apps.ts` and `config.ts` define which apps (keyspaces) this deployment serves, taken from environment variables. One app is the `backend` and the rest are `frontend`.
  - Entries are keyed by (language, app, key).
- **Security and audit**
  - `authorization.yaml` and `authorization-roles.yaml` declare the `Locale` rules and per-role grants. The roles file is merged into the generated shared rules by `npm run regenerate`.
  - `audit.ts` registers the audit actions through module augmentation. Reads are not audited.
- **Tests (`tests/`)**
  - Contract tests for `/locales` pin the boundary between the two tiers. A database-registered language must never imply that the API can answer in it.

## How it connects

- **`src/infrastructure/`**: `@infrastructure/i18n` rebuilds the overlay from these rows and runs the locale middleware. This module's `onRegistered` hook wires into both.
- **`src/modules/*` (cart, notes, products)**: `locales` cannot import other modules. Instead, `onRegistered` receives the enabled modules, resolves their translatable declarations with `resolveTranslatables(modules)`, and passes the result into `services/translatables.ts`. Sibling modules may import `locales` only through `index.ts`.
- **Repository root and shared rules**: the authorization roles YAML feeds `shared/rules/authorization-roles.generated.yaml`. The authorization model is documented in `docs/understand/authorization-model.md`.

## Where to start

- `module.ts`: the header explains the two-tier design, and `onRegistered` shows how the module plugs into the kernel and i18n.
- `services/index.ts`: lists the full service surface, from which the controllers and routes are easy to follow.

## Connected modules
```mermaid
flowchart LR
    m_src_modules_locales["src/modules/locales/"]
    m_scenarios["scenarios/<br/>57 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_src_modules_cart["src/modules/cart/<br/>82 files"]
    m_src_modules_notes["src/modules/notes/<br/>54 files"]
    m_src_modules_products["src/modules/products/<br/>80 files"]
    m_src_modules_locales --- m_scenarios
    m_src_modules_locales --- m_src
    m_src_modules_locales --- m_src_infrastructure
    m_src_modules_locales --- m_src_modules_cart
    m_src_modules_locales --- m_src_modules_notes
    m_src_modules_locales --- m_src_modules_products
    style m_src_modules_locales stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_scenarios|scenarios/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules_cart|src/modules/cart/]] · [[target-repo_src_modules_notes|src/modules/notes/]] · [[target-repo_src_modules_products|src/modules/products/]]

## Files
- `src/modules/locales/apps.ts` — Defines which apps (keyspaces) this deployment holds translations for. An app is one consumer of the translation service; entries are identified by (language, app, key), so two apps can share a key with unrelated meanings. The app set is configuration (environment variables), not database data, so an admin or import typo can't create a keyspace nobody serves. Exactly one app is the `backend`; all others are `frontend`. `GET /locales/apps` publishes the full list.
- `src/modules/locales/audit.ts` — Declares the audit action strings that the locales module emits. Every action corresponds to a write that changes what users read. Reads are deliberately not audited, so these rows are the only history. The actions are registered through TypeScript module augmentation rather than a shared enum (the rationale is documented in `src/modules/account/audit.ts`).
- `src/modules/locales/authorization-roles.yaml` — Declares which authorization grants each role and audience receives from the `locales` module. Per its header comment, it is merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. The authorization model is documented in `docs/understand/authorization-model.md`.
- `src/modules/locales/authorization.yaml` — Declares the authorization rules and rule sets for the `locales` module. Each rule is an action on the `Locale` subject, and the sets bundle those rules under names that can be granted together.
- `src/modules/locales/config.ts` — Defines the locales module's configuration slice: which translation apps this deployment holds words for. The values are not read directly from this file; they are read through `./apps.ts`.
- `src/modules/locales/controllers/delete-locale-entry.ts` — Express controller for `DELETE /locales/:locale/apps/:app/entries/:entryId` (admin). It is a thin HTTP adapter over `localeService.removeEntry`: it removes one key from one language only, leaving other languages' rows for that key intact. It responds with no body; the removed key is recorded in the audit trail instead.
- `src/modules/locales/controllers/delete-locale.ts` — Controller for `DELETE /locales/:locale` (admin). It is a thin HTTP adapter over `localeService.removeLanguage`, which removes a language and every string translated into it. On success it returns an empty 204 response.
- `src/modules/locales/controllers/get-entity-translations.ts` — Express controller for `GET /locales/translations/:entityType/:id` (admin). It is a thin HTTP adapter over `localeService.getEntityTranslations`, returning every locale the given entity has a translation row for in a single response.
- `src/modules/locales/controllers/get-locale-apps.ts` — Express controller for `GET /locales/apps`. It is a thin HTTP adapter that returns every app this deployment holds words for, delegating the lookup to `localeService.listApps()` so the data source can change without the controller knowing. The response is public, cacheable, and identical for every caller (no user data).
- `src/modules/locales/controllers/get-locale-entries.ts` — Express controllers for the admin read endpoints over a language's dictionary entries: the flat paginated lists (`GET /locales/:locale/entries` and `GET /locales/:locale/apps/:app/entries`) and the single-entry read. They are thin HTTP adapters over `localeService`: validate input, call the service, and shape the response.
- `src/modules/locales/controllers/get-locale-messages.ts` — Express controller for `GET /locales/:locale/messages`. It is a thin HTTP adapter over `localeService.readMessages`. It returns the client's dictionary for one language, nested to match `GET /locales/:locale`. The endpoint is public and cacheable.
- `src/modules/locales/controllers/get-locales.ts` — Express controllers for the read side of the locales API: the manifest of languages (`GET /locales`), a single language row (`GET /locales/:locale`), and this API's own filesystem-backed message dictionary for one language (`GET /locales/:locale/dictionary`).
- `src/modules/locales/controllers/post-locale-activation.ts` — Express controllers for `POST /locales/:locale/activate` and `POST /locales/:locale/deactivate`, the admin action endpoints that switch a language on or off. The controllers are thin. Refusals, cache clearing, overlay refresh and the audit row all live in the locale service. These handlers only run the service call and map the result to a response.
- `src/modules/locales/controllers/post-locale-entry.ts` — Express controller for `POST /locales/:locale/apps/:app/entries` (admin). It adds a single key to an app's locale dictionary: validates the body, delegates creation to the locale service, and replies with a `201 Created` response for the new entry.
- `src/modules/locales/controllers/post-locale.ts` — Express controller for `POST /locales` (admin). It registers a new language in the dynamic locale tier. Once created, the language is served immediately: the next request is negotiated against the updated list, and translated text and search follow. The API's own messages fall back to the default language until a dictionary file is deployed for it. Editing and removal live in `./update-locale.ts` and `./delete-locale.ts`.
- `src/modules/locales/controllers/put-locale-entry.ts` — Express controller for `PUT /locales/:locale/apps/:app/entries/:entryId` (admin). It edits the value of a single locale entry. The app is a path segment, so a PUT replaces exactly what the GET on the same URI lists.
- `src/modules/locales/controllers/update-entity-translations.ts` — Thin Express HTTP adapters for `PUT` and `PATCH /locales/translations/:entityType/:id` (both admin). They validate the request, apply an `If-Match` precondition, call the locale service, and return the entity's updated translations. PUT replaces the whole set (a stored locale the body doesn't name is deleted, and fields a sent locale omits are cleared). PATCH merges per RFC 7396 (an object merges field by field, `null` deletes, an absent key is left alone). It mirrors the replace/merge split used by `update-locale-entries.ts`.
- `src/modules/locales/controllers/update-locale-entries.ts` — Express controllers for the two bulk imports of an app's locale entries. PUT replaces the whole set (unsent keys are deleted); PATCH merges (unsent keys are untouched, `null` deletes). They are separate methods rather than one route with a flag, so a mis-set boolean can't silently empty a dictionary.
- `src/modules/locales/controllers/update-locale.ts` — Defines the HTTP controllers for `PUT /locales/:locale` (full replace) and `PATCH /locales/:locale` (partial merge). Both are produced by the shared `createUpdateController` factory. The locale tag identifies the dictionary that every entry references, so it is read only from the URL path and never from the request body.
- `src/modules/locales/factories.ts` — Test/seed fixture builders for the locales module. It provides two factories, one for a language row and one for a translated-entry row. Both pin an `_id`, because `insertIfAbsent`/`upsertById` key their idempotency on it. Fields a factory doesn't set fall through to the schema `default:` values in `./model`, so seeded data reflects the schema rather than the factory's own guesses.
- `src/modules/locales/index.ts` — Public barrel for the `locales` module. It is the only surface that sibling modules may import. It re-exports the module's service API and its model types, so other modules never reach into internal files.
- `src/modules/locales/model.ts` — Defines the Mongoose schemas, document/model types, and small normalization helpers for the three collections behind the OVERRIDE tier of translations: languages, locale entries (individual translated strings), and per-entity translations. The module doc states that nothing here is awaited on the request path. `t()` reads these rows only through an overlay that `@infrastructure/i18n` rebuilds at boot, on a timer, and after a write. If Mongo is down, the overlay goes stale, but requests still resolve their own copy.
- `src/modules/locales/module.ts` — Manifest entry for the `locales` module. It declares the module's routes, config, own message files and personal-data handling. Its `onRegistered` hook installs the module's kernel ports and wires the i18n and locale-middleware pieces that need the full list of enabled modules. The header comment describes two tiers that never merge: deployed dictionary files loaded into i18next at boot, and runtime overrides stored by this module. Neither is awaited on the request path.
- `src/modules/locales/module.yaml` — Module manifest for the `locales` module. It describes the module as "Language discovery and the API's own message dictionary." and gives its classification metadata.
- `src/modules/locales/openapi.yaml` — OpenAPI 3.1.0 contract (v0.1.0) for the `locales` module. It defines the module's error codes, its `Locales` tag, and its HTTP paths for supported languages, apps, dictionaries, messages and entries. Its header comments also explain how the module's two translation tiers work.
- `src/modules/locales/presenters.ts` — Converts a locale entry document into its wire shape (`LocaleEntry`) for single-document write responses. Stored documents are typed as stored, not as the API contract promises, so this presenter centralizes the conversion instead of scattering casts.
- `src/modules/locales/repository.ts` — Holds the queries for the two locale collections: languages (`localeModel`) and entries (`localeEntryModel`). It also enforces one invariant. Every write to `localeentries` goes through a function here that also bumps the language's `revision`, and the rows and the bump share one transaction. The `revision` is what clients use to decide when to re-download. It is also the `If-Match` fence for imports, so a row written before its bump could let a stale import through.
- `src/modules/locales/routes.ts` — Express router for locale discovery and translation administration, mounted at `/locales`. Reads of languages and dictionaries are public, because an unauthenticated client needs a dictionary. Every write is permission-gated and invalidates the shared Redis cache by tag.
- `src/modules/locales/services/actions.ts` — Decides what a caller may do to a language, in one place, so no client re-derives the rules. It combines the state half (is the language active, is it the fallback locale) with the caller half (which of the two keys `update:Locale` and `delete:Locale` they hold) in `languageActions`. The presenter only maps the finished block.
- `src/modules/locales/services/capabilities.ts` — Builds the locale "manifest": which languages this deployment offers and what each can do. It merges two tiers, static languages (deployed dictionary files) and dynamic languages (rows registered in the database), into one sorted list without treating them as the same capability. It also provides the read and write-answer helpers that return this representation.
- `src/modules/locales/services/entries.ts` — Service layer for locale entries: the translated key/value rows of one language, scoped to one app. It handles paged reads, single-entry CRUD and bulk import. Every write is narrowed to a single app, because a key is unique only within one app's keyspace and collisions only matter inside the tree they share. It returns `ResponseSuccess`/`ResponseReject` objects rather than throwing.
- `src/modules/locales/services/index.ts` — Barrel for the locale service layer. It gathers the service functions from the sibling files (`./keys`, `./capabilities`, `./actions`, `./languages`, `./entries`, `./messages`, `./translatables`, `./translations`) and exposes them as one object, `localeService`. The module doc says these functions write the override tier, and that `t()` and the locale middleware never await them. Overrides reach `t()` only through an overlay that is rebuilt off the request path.
- `src/modules/locales/services/keys.ts` — Holds the key rules for translation keys: everything that decides whether a dotted key can be stored and rendered. It is internal to `services/` and shared by `entries.ts` and `messages.ts`, with no single owner. It is pure and database-free. Its rules return a rejection rather than a verdict, so they stay in `services/`.
- `src/modules/locales/services/languages.ts` — Service layer for language (locale) rows: registering, editing, activating/deactivating, and removing a language together with everything translated into it. It also hosts the shared rules other services reuse: what "language not found" looks like, and that a write under an unknown app is refused (it would store invisible copy). Reads filtered by an unknown app need no rule, since they naturally return an empty page.
- `src/modules/locales/services/messages.ts` — Provides the two reads that serve stored translation copy: the overrides a frontend client downloads for one language, and the overrides the API itself overlays on its built-in i18n. Both turn flat repository rows into nested message trees via `buildMessageTree`. They differ in which app's keyspace they may serve: frontend apps only for clients, the backend app only for the API.
- `src/modules/locales/services/overlay.ts` — Small helper module that triggers a refresh of the database-backed locale overlay after writes that may have changed it. Both `entries.ts` and `languages.ts` route their write paths through it, so a new write path gets the refresh by construction instead of its controller having to remember it.
- `src/modules/locales/services/translatables.ts` — Holds the `translatables` registry as seen by the `locales` module: a lookup from `entityType` to its `TranslatableTarget`. The module never builds it. `locales` cannot import `src/modules/*`, so the module's `onRegistered` hook builds the lookup with `resolveTranslatables(modules)` once all enabled modules are known and passes it in here.
- `src/modules/locales/services/translations.ts` — The translator's door for the locales module. It reads every locale an entity has and applies PUT or PATCH writes to translations. It is generic over whatever the `translatables` registry declares. It never writes the entity's own collection, except to stamp it edited. The entity's own text is the default language, so only the other languages are stored as rows here.
- `src/modules/locales/tests/contract/api.contract.test.ts` — Contract tests for the `/locales` HTTP API, covering both tiers of language support: deployed static files, which the API can answer in, and database-registered languages, which clients can only download. `openapi.yaml` can pin only the manifest's shape, because the deployed languages are runtime state. These tests therefore also guard the boundary between the tiers. A language existing in the database must never imply that the API can answer in it. A change that collapses the two tiers should fail here, not in a client.
- `src/modules/locales/tests/contract/support.ts` — Shared setup helper for the locales contract test suites. It registers a language through the real `POST /locales` route, so each suite can start from an existing language without repeating the request and its error handling.
- `src/modules/locales/tests/contract/translations-core.contract.test.ts` — Contract tests for the `/locales/translations/:entityType/:id` endpoints, using the core `note` entity type. It is the core twin of `translations.contract.test.ts`, which covers the shop's `product` type. It has the same branches, so the translation endpoint's contract stays proven when the shop modules are removed.
- `src/modules/locales/tests/contract/translations.contract.test.ts` — Contract tests for the `/locales/translations/:entityType/:id` endpoints, which read and write an entity's translated fields through the registered entity types. `products` is the only registered type today. These cases sit apart from the other `/locales` contract suites (languages, dictionary), so removing the shop means deleting this file and nothing else.
- `src/modules/locales/tests/factories.ts` — Test helper that persists locales to the test database. The builder (`makeLocale`) lives in `src/modules/locales/factories.ts`. This file only saves what the builder returns through the repository.
- `src/modules/locales/tests/integration/blank-tag.test.ts` — Integration test that guards a single edge case: a `PATCH /locales/{locale}` request whose `{locale}` path segment is blank once trimmed (`/locales/%20`) must return a response instead of hanging. The tag normalizes to `''`, which matches no language id, so the write falls through to the ordinary 404.
- `src/modules/locales/tests/integration/language-switch-cache.test.ts` — Integration test proving that deactivating or reactivating a language reaches the next anonymous reader of the cached language manifest (`GET /locales`) and the cached dictionary (`GET /locales/:tag/messages`). It is the core-module twin of `tests/integration/translation-cache-invalidation.test.ts`, which checks the same rule on the shop's cached product read. The note entity is read uncached, so it has no stored response to go stale. It follows the double and shape used in `locale-cache-invalidation.test.ts`. The assertion is that the cached response disappears, not that an invalidation function was called.
- `src/modules/locales/tests/integration/locale-cache-invalidation.test.ts` — End-to-end integration test that an admin write in the locales module reaches the next anonymous reader. The public dictionary and manifest are cached for an hour, and the cache tag a read stores under and the tag a write clears (`locale:<code>`, `locales:manifest`) are declared separately with no type-check linking them. The test asserts that the cached response actually disappears after a write, not merely that an invalidation function was called.
- `src/modules/locales/tests/integration/manifest-visibility.test.ts` — Integration test for `GET /locales` (the locale manifest). It covers a language that has a deployed dictionary file but is switched off in the database. The manifest must report such a language as `active: false` to every caller, because a client that bundles the language itself needs that row to stop offering it. A sitemap, on a tier that has one, lists only active languages, so it omits it. The test guards against a past bug where the file-backed language came back as `active: true`.
- `src/modules/locales/tests/integration/model.test.ts` — Integration tests for the two locale Mongoose models (language and locale entry). They check that neither collection leaks `_id`/`__v` on either response path (hydrated `toJSON` and the `.lean()` search path), and that schema defaults, tag normalization, and the derived `baseLanguage` field behave as the schema defines them rather than as a fixture claims.
- `src/modules/locales/tests/integration/repository.test.ts` — Integration tests for the locales module's write paths, run against a real Mongo database. The properties covered would pass trivially against an in-memory fake: the revision counter moving with each write, a cascade across two collections, and an import's effect on rows it was not given. No HTTP or auth is involved.
- `src/modules/locales/tests/integration/translations-core.test.ts` — Integration test, run against a real MongoDB, for the translator's door on the locales service: `getEntityTranslations` and `updateEntityTranslations` (the visible part also touches `replaceEntityTranslations`). It uses the core `note` entity as the translatable target. It is the "core twin" of `translations.test.ts`, which covers the shop product (a second translatable field, so the field-by-field merge-patch rules live there). The same branches are proved here so the door stays covered when the shop modules are stripped.
- `src/modules/locales/tests/integration/translations.test.ts` — Integration tests, run against a real Mongo database, for the locales service's translator-facing API: `localeService.getEntityTranslations` and `localeService.updateEntityTranslations`. They cover the registry lookup, the `locales` collection check, the digest computed from the entity's own text, and default-language handling.
- `src/modules/locales/tests/integration/update-audit.test.ts` — Integration tests that pin down what the locale service writes to the audit trail. A language's display fields are recorded by value (old and new). An entry's text is never recorded: only its key and the fact that `value` changed. The audit trail is not meant to be a second copy of the dictionary.
- `src/modules/locales/tests/unit/apps.fixture.ts` — A tiny test fixture that supplies the two app ids the locales test suite writes rows under: the demo backend and frontend apps. The values are read from the app registry instead of being hard-coded, so tests can't drift from what the service accepts.
- `src/modules/locales/tests/unit/apps.test.ts` — Unit tests for the locale app registry in `src/modules/locales/apps.ts`. They check that the registry is built from environment configuration, with the demo backend/frontend pair as the default. Readers are lazy, so each case sets the environment and then reads.
- `src/modules/locales/tests/unit/routes.test.ts` — Unit tests that pin down the locales router's route table: which endpoints are mounted and in what order, who may call them, and how each is cached or invalidated. The file's header says it asserts two deliberate choices so that "fixing" either one fails loudly. Reads are public, because a client that couldn't reach the API is the one that needs a dictionary. Every admin route declares its own guards, with no router-level gate, because public reads must be declared first.
- `src/modules/locales/tests/unit/schema-contract.test.ts` — Unit tests that pin the contracts of the locale Mongoose schemas (`localeSchema`, `localeEntrySchema`) and the `deriveBaseLanguage` helper. They guard the two unique indexes that make the translation tier addressable (`locales_tag` and `localeEntries_locale_app_key`, which lets a merge be an upsert) and the tag normalisation that keeps those indexes from being bypassed by case variants like `EN-gb` vs `en-GB`.
- `src/modules/locales/tests/unit/service.test.ts` — Unit tests for the pure half of `localeService`: the message-tree builder, the key-collision rules and the manifest merge. These decisions fail silently when wrong (a dropped key, a language claiming a capability it lacks), so they are asserted directly without touching the database. The write paths that call them are covered elsewhere: Mongo-backed in `repository.test.ts` and over HTTP in the contract suite.
- `src/modules/locales/tests/unit/translations.test.ts` — Unit tests for `deriveSourceDigest`, the pure part of the translation write path. The module's other behavior (the `locales`/`translations` collections and the registry) is not covered here. It is tested through Mongo in the module's integration suite, which uses a product as its translatable entity.

---
[[target-repo_INDEX|← target-repo index]]
