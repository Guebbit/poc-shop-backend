---
source: tests/cross-cutting/contract-search-parity.test.ts
source_sha256: df540c3f1e0da7740a7f81fb8763b4340d36d2032544508836e5cb232fc2fe90
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-15T06:37:36.749112+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/contract-search-parity.test.ts

## Purpose
A contract test over the bundled OpenAPI spec (`src/modules/site/openapi.yaml`). Four resources expose the same filters twice: `GET /<resource>?…` and `POST /<resource>/search {…}`. The two spellings share one controller, query and cache entry, and are linked by `x-alias-of`. The test checks that the two spellings *ask* alike (same filter validation constraints) and *answer* alike (same success status and schema). It exists because the spellings had drifted. For example, `GET /tasks` declared `status` as a bare string while `POST /tasks/search` declared a four-value enum.

## Key elements
- `spec`: the parsed OpenAPI bundle, read from `src/modules/site/openapi.yaml`.
- `resolve(node)`: follows local `#/...` `$ref` pointers recursively inside the bundle, with no I/O.
- `constraints(schema)`: serializes only the validation shape (`type`, `format`, `enum`, `minimum`, `maximum`, `minLength`, `maxLength`, `pattern`) to a string, or `'ABSENT'` if the schema is undefined. Comparing strings means a failure prints both sides.
- `searchPairs`: discovered at load time. It takes every `POST …/search` path and maps its `x-alias-of` operationId to the list route that owns it, keeping only pairs where the list route was found.
- `aliases`: every operation with `x-alias-of`, with its target operationId and the resolved canonical operation. This covers search pairs and hard-delete pairs.
- `successShape(operation)`: the first 2xx status plus its `application/json` schema as one string, or `'NO 2xx'`.
- Test group `a search accepts the same filters in both spellings`:
  - `found every search pair` compares the discovered `/…/search` routes with an `owners` list (notes, orders, payments, products, tasks, users), filtered by `isDeployed(module)`.
  - A parameterized case per pair builds a map of query parameters from the `GET` and a map of body properties from the `POST`, then lists every name whose `constraints` differ, including names present on only one side.
- Test group `an alias answers like its canonical`:
  - `found the aliases` asserts more than 2 aliases exist.
  - `every x-alias-of names an operation that exists`.
  - `both spellings return the same success status and schema`.

## Relationships
- `tests/support/paths.ts`: imported as `@tests/paths`. Its `isDeployed(module)` decides which modules' search routes are expected, so the discovery check follows what is deployed.

## Notes
- `description` and `default` are deliberately not compared. Prose may differ legitimately, and `normalizePagination` owns the defaults, since a query string and a JSON body need not agree about absence.
- The "found" tests guard against vacuous passes: if discovery broke, the parity cases would silently check nothing.
- New pairs are covered without editing the file. Only the `owners` list in `found every search pair` needs updating when a module is added or its route prefix differs from its name.
- The failure mode targeted is a filter that one spelling accepts and the other lacks, so a client could send a filter the API ignores.
