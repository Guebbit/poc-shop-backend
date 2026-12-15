---
source: tests/support/account-export.ts
source_sha256: d20acc9b0087cb3a1eaf972c2f77160a3f103f97dc8cd54fb3867dc097595df4
context_sha256: 806fdde7daa0d8e3db127ee575d058c4e2d6c173d2d88749e1445b9851a5902f
generated_at: 2026-12-14T15:57:08.418632+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/account-export.ts

## Purpose
Test helper that drives the account data export the way a client does: request the export, wait for its build, then download it. With no broker in a test run, the build runs inline after the `202`, so waiting means calling the service's own settle hook instead of polling. The download goes through the real route.

## Key elements
- `DownloadedExport` (interface): the result of a full request-and-download.
  - `request`: the `POST` answer, with `status`, `id` and `location` (the response's `location` header, possibly `undefined`).
  - `status`: the status of the `GET` download.
  - `data`: the downloaded document, a `Record<string, unknown>` holding the export's sections.
- `requestAndDownloadExport(bearer)`: takes the caller's `Authorization` header value and does the following:
  1. `POST /account/export`, and read `id` from the response body.
  2. `await settleInlineExports()`.
  3. `GET /account/export/file`.
  4. Return a `DownloadedExport`.

## Relationships
- Imports `api` from `@tests/http` (the `tests/support/http.ts` neighbor) to issue the HTTP requests.
- Imports `settleInlineExports` from `src/modules/account/services/export.ts`. This is the hook that waits for the inline build to finish.
- The neighbor tests are its consumers: the contract tests in `src/modules/account/tests/contract/`, `tests/cross-cutting/personal-data-export-isolation.test.ts`, and the integration tests `export-note-translations`, `staff-reads-shop` and `staff-reads`. They use it to obtain a downloaded export.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- The helper does not assert on statuses. It returns both the `POST` and `GET` statuses so each test can check them.
- It assumes the `POST` body contains an `id`, and it does not guard against a missing one.
- The download call does not use the returned `id`. It fetches `/account/export/file` with the same bearer.
- It relies on exports being built inline. With a real broker, `settleInlineExports` would not necessarily cover the build.
