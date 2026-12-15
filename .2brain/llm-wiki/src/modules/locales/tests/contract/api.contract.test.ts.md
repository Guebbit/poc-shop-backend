---
source: src/modules/locales/tests/contract/api.contract.test.ts
source_sha256: b3973ea1e7db43e98ec06e83d42a3e8c411e9eab64582f389d93b19a95af5aef
context_sha256: b7e9b4768ae705772ba7533ed77f36b7e6faae3c7812b77ad93c81125973322f
generated_at: 2026-12-14T12:54:36.519007+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/locales` HTTP API, covering both tiers of language support: deployed static files, which the API can answer in, and database-registered languages, which clients can only download. `openapi.yaml` can pin only the manifest's shape, because the deployed languages are runtime state. These tests therefore also guard the boundary between the tiers. A language existing in the database must never imply that the API can answer in it. A change that collapses the two tiers should fail here, not in a client.

## Key elements
- **`setupTestDb()`**: called at module level to set up test database state.
- **`createEntry(bearer, tag, key, value, app = 'demo-fe')`**: local helper that POSTs `/locales/:tag/apps/:app/entries` through the real route. It throws if the status isn't 201, and otherwise returns the new entry's id.
- **`tags(response)`**: local helper that extracts the language tags from a manifest response.
- **`describe('GET /locales')`** covers the manifest:
  - Its tags equal `listSupportedLocales()`, and `default` and `fallback` match the i18n getters.
  - A database-only language (`pt`) has `apps: ['demo-fe']` and `source: 'dynamic'`.
  - A language in both tiers (`it`) merges into one row, with `apps: ['demo-be', 'demo-fe']` and `source: 'both'`.
  - `entryCount` and `revision` are reported.
  - Inactive languages are hidden from anonymous callers but listed to an API key holding `display:Locale`.
  - The endpoint is public.
- **`describe('GET /locales/:locale/dictionary')`** covers the API's own dictionary:
  - It serves the shared Italian translation file's keys plus keys contributed by modules.
  - It returns a 404 problem+json for unknown locales.
  - It still returns 404 for a database-only language, which is the tier boundary stated as a test.
  - Traversal-style inputs (`..%2F..%2Fpackage`, `%2Fetc%2Fpasswd`, and a locale with a file extension) return 404 and never reach the filesystem.
- **`describe('GET /locales/:locale')`** covers a single language:
  - A registered language matches the list row.
  - Following the `Location` header from `POST /locales` returns the same body as the creation response.
  - A static-only language (`en`) has `source: 'static'`, all `actions` false, and no `id` or `createdAt`.
  - An unknown language returns 404.
  - An inactive language is a 404 for visitors and 200 for staff.
- **`describe('GET /locales/:locale/messages')`** covers the client-side dictionary:
  - Dotted keys are served as a nested tree.
  - The response carries a `revision`.
  - A language with no entries returns an empty `messages` object.
  - The remaining tests, including one about public access, are beyond the portion visible here.

## Relationships
- **`@infrastructure/i18n`** (`index.ts`, with `catalog.ts` and `context.ts` as neighbors): supplies `listSupportedLocales`, `getDefaultLocale`, `getFallbackLocale` and `translator`. The tests compare API output against these.
- **`./support`** (`src/modules/locales/tests/contract/support.ts`): supplies `createLanguage` and the `PORTUGUESE` fixture.
- **`tests/support/*`**:
  - `@tests/contract` is imported for its side effects.
  - `setup-test-db.ts` provides `setupTestDb`.
  - `http.ts` provides `api` and `authenticateAs`.
  - `credentials.ts` provides `credentialHolding`.
  - `ids.ts` provides `MISSING_ID`.
  - `api.ts` and `routes.ts` are graph neighbors, but no direct use of them is visible in the shown code.
- **`tests/unit/scripts/contracts/root-assembly.test.ts`**: a graph neighbor, with no interaction visible in this file's content.

## Notes
- Tests run through the real HTTP routes, and setup uses real endpoints (`createLanguage`, `createEntry`) rather than direct DB writes.
- The dictionary test checks for "extra namespaces" beyond the shared Italian translation file, so it doesn't hardcode module names.
- `translator` and `MISSING_ID` are imported, but their use isn't visible in the shown portion.
- The `/locales` manifest is public because the client that most needs it may be the one that just failed to authenticate.
