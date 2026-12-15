---
source: src/modules/locales/tests/contract/support.ts
source_sha256: c53fc8248113d1655f53019a7a90b0714a0aabd8a25cd335966ed8cd9ccebe6c
context_sha256: 8b57153b33bd33209f87dd235b562bddfc9afd29a6312465387a9069bac88ee4
generated_at: 2026-12-14T12:54:41.640236+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/contract/support.ts

## Purpose
Shared setup helper for the locales contract test suites. It registers a language through the real `POST /locales` route, so each suite can start from an existing language without repeating the request and its error handling.

## Key elements
- `PORTUGUESE`: default language payload, `{ tag: 'pt', name: 'Portuguese', nativeName: 'Português' }`. Cases use it unless they override it.
- `createLanguage(bearer, body = PORTUGUESE)`: sends `POST /locales` with the `Authorization` header set to `bearer` and `body` as the payload. It returns `response.body.tag` as a string. If the status isn't `201`, it throws an `Error` that includes the status and the JSON response body.

## Relationships
- Imports `api` from `@tests/http`. This is the HTTP test client, probably backed by the `tests/support/http.ts` neighbor. `createLanguage` calls it to issue the request.
- The contract suites `api.contract.test.ts`, `translations-core.contract.test.ts` and `translations.contract.test.ts` sit in the same directory and are its likely consumers. The file's own docstring says the suites share this setup.
- `tests/support/api.ts` is a graph neighbor, but this file doesn't visibly use it.

## Notes
- `bearer` is passed verbatim as the `Authorization` header value. The caller must supply the full string, including any `Bearer ` prefix.
- Only status `201` counts as success. Any other status, including other 2xx codes, makes setup fail with a descriptive error.
- Because it goes through the real route, a bug in `POST /locales` surfaces as a setup failure in every suite that uses this helper.
