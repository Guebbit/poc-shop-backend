---
source: tests/cross-cutting/contract-search-parity.test.ts
generated_at: 2026-12-14T15:24:24.794544+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/contract-search-parity.test.ts

## Purpose
A contract test over the bundled `openapi.yaml`. Several resources expose the same filters twice: `GET /<resource>` with query parameters, and `POST /<resource>/search` with a JSON body. The operations are linked by `x-alias-of`. This file checks that the two spellings *ask* alike (same filter validation constraints) and *answer* alike (same success status and schema). It exists because the spellings had drifted. For example, `GET /tasks` declared `status` as a bare string while `POST /tasks/search` declared a four-value enum.

## Key elements
- `spec`: the parsed `openapi.yaml` bundle, read from `../../openapi.yaml` relative to this file (a path two levels above `tests/cross-cutting/`).
- `resolve(node)`: follows local `#/...` `$ref` pointers within `spec`, recursively, with no I/O.
- `constraints(schema)`: serializes only the validation shape (`type`, `format`, `enum`, `minimum`, `maximum`, `minLength`, `maxLength`, `pattern`) into a string. It returns `'ABSENT'` for an undefined schema. A string is used so failures print both sides.
- `searchPairs`: discovered at load time. It takes every `POST .../search` path and maps its `x-alias-of` operationId back to the list route.
- `aliases`: every operation with `x-alias-of`, paired with its canonical operation (which may be `undefined`).
- `successShape(operation)`: the first 2xx status plus its `application/json` schema, as one string (`'NO 2xx'` if there is none).
- Test group "a search accepts the same filters in both spellings":
  - `found every search pair` compares the discovered search routes against an expected list. The list is built from an `owners` table (notes, orders, payments, products, tasks, users) filtered by `isDeployed(module)`.
  - `it.each(searchPairs)` compares query parameters of the GET list route against the body properties of the POST search request. It reports any filter whose constraints differ or which is missing on one side.
- Test group "an alias answers like its canonical":
  - Asserts more than 2 aliases were found.
  - Asserts every `x-alias-of` target exists.
  - Asserts the alias and its canonical have the same success shape.

## Relationships
- `tests/support/paths.ts` (imported as `@tests/paths`): supplies `isDeployed`. It limits the expected search routes to modules that are deployed in the current setup.

## Notes
- `description` and `default` are deliberately excluded from comparison. Prose may differ legitimately, and `normalizePagination` owns the defaults.
- The sanity tests ("found every search pair", "found the aliases") guard against vacuous passes if discovery silently matches nothing.
- New pairs are picked up automatically. However, the `owners` list in `found every search pair` must be updated by hand when a new module gains a search route.
- The alias group also covers non-search aliases, such as the hard-delete pairs noted in the comments.
