---
source: src/modules/sitemap/tests/contract/api.contract.test.ts
source_sha256: 4e95e79e2ec90e12b191b62ae246a04c0ebf0233abf0b23270610e88b2d171ec
context_sha256: 9b402de1c039e647f20747f3a8db7445b6e3cb5632806c74abcde2699532ad79
generated_at: 2026-12-15T06:30:56.446143+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/sitemap/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/sitemap` HTTP endpoints. The sitemap files are XML, so these tests only check the status, the media type and the declared headers. What is inside a file (entries, alternates, `lastmod`, the split at the file limit) is covered by `src/modules/notes/tests/integration/sitemap.test.ts`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `GET /sitemap/index.xml`: expects status 200, a `content-type` starting with `application/xml`, and `cache-control: public, max-age=3600`.
- `GET /sitemap/{source}-{page}.xml`:
  - `pages-1.xml` (a run the index lists): expects 200, the same XML content type, and the same `cache-control` header.
  - `pages-99.xml` (a run the index does not list): expects 404.
  - `nothing-1.xml` (a source nothing registered): expects 404.

## Relationships
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effects, with no named imports. It is the shared contract-test setup.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.
- `@tests/http` (`tests/support/http.ts`): provides `api()`, the HTTP client used to issue the `GET` requests.
- `tests/support/api.ts`: a graph neighbor, but this file doesn't import it directly.

## Notes
- The error cases assert only the 404 status, not the body.
- The `pages-1` test assumes the seeded database lists a `pages` source with a first page.
