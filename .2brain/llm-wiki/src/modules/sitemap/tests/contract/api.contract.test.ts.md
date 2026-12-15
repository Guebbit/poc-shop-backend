---
source: src/modules/sitemap/tests/contract/api.contract.test.ts
generated_at: 2026-12-14T14:17:54.378497+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/sitemap` HTTP endpoints. Sitemap files are XML, so the spec only checks status codes, media type and declared headers. File contents (entries, alternates, `lastmod`, splitting at the file limit) are covered by a separate integration test, `tests/integration/sitemap.test.ts`, not by this file.

## Key elements
- `setupTestDb()` call: sets up the test database for the suite.
- `GET /sitemap/index.xml` test: expects 200, `content-type` starting with `application/xml`, and `cache-control: public, max-age=3600`.
- `GET /sitemap/{source}-{page}.xml` tests:
  - `pages-1.xml` (a run the index lists): expects 200, the same XML content type and the same cache header.
  - `pages-99.xml` (a run the index does not list): expects 404.
  - `nothing-1.xml` (a source nothing registered): expects 404.

## Relationships
- `tests/support/contract.ts`: imported for its side effects (`import '@tests/contract'`), which is presumably the contract-test setup.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, called at module level.
- `tests/support/http.ts`: provides `api()`, which the tests use to issue the GET requests.
- `tests/support/api.ts`: not imported directly by this file. It is a graph neighbor only.

## Notes
- The 404 cases assert only the status, not the body or headers.
- The `pages-1` case relies on a `pages` source with at least one run existing after the test DB setup.
