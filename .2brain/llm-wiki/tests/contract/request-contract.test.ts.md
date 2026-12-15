---
source: tests/contract/request-contract.test.ts
source_sha256: 21f314650bd5b40c95d1ddcc50bfd8885a1c9f957f1926dc27dc4430ab064995
context_sha256: 63b55b843fcf13d5924121da1664999ea281bc71114586354394e0d91a5f37a6
generated_at: 2026-12-14T15:19:28.597215+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/request-contract.test.ts

## Purpose
Contract-derived request tests for write endpoints and query parameters. For each operation, it checks that the API accepts every payload its own OpenAPI contract declares legal (`validPayload()` → 2xx) and rejects what the contract declares illegal (`invalidPayloads()` → 422 with a `Problem` body). It mirrors the other `tests/contract/*` files, which compare responses against `openapi.yaml`. It is additive to the deterministic scenarios in each module's factories file.

## Key elements
- **Header comment**: lists four mechanisms that cause contract/validator drift:
  - a spec format that doesn't describe the field (for example `ImageUrl` as `uri-reference`);
  - `.extend()` on a generated schema replacing a field and dropping its constraints;
  - coercion that runs before validation for `multipart/form-data` only and hides wrong types;
  - validating only a `.pick()` subset, so an unchecked field reaches Mongoose as a CastError (500 instead of 422).
- **`ownedBy(module, rows)` / `idsOwnedBy(module, ids)`**: keep table rows or operation ids only when the module is deployed (`isDeployed`). The tables then stay exact in a checkout that lacks a module.
- **`adminQuery(path)` / `adminQueryWith(path, base)`**: build an admin-authenticated GET with the query string appended. `adminQueryWith` adds required base parameters first.
- **`withRealLocale()`**: creates the locale `qp` through `givenLocale` so `/locales/{locale}/...` routes reach query validation instead of returning 404.
- **`QueryFixture` / `QUERY_FIXTURES`**: map `"METHOD /path"` to a `request(query)` function that hits the real route. Most use admin auth. `GET /account/consultations` uses a plain `user`. `GET /locales/{locale}/messages` is public. `DELETE /notifications` is also covered.
- **`invalidQueryValues(schema)`**: returns violating values for a schema. It returns one for an `enum`, one candidate string the `pattern` refuses, or `maximum + 1` and `minimum - 1`. It throws if nothing can violate the schema.
- **`isConstrainedQuery(schema)`**: true when the schema has an `enum`, `pattern`, `maximum` or `minimum`.
- **`QUERY_CASES`**: built from `listOperations()` as every (operation key, param name, violating value) combination.
- **`describe('invalid query parameters (contract-derived)')`**:
  - one test asserts every operation with a constrained query parameter has a fixture;
  - an `it.each` over `QUERY_CASES` expects 422 for each violating value.

## Relationships
- `tests/support/spec-walk.ts`: supplies `listOperations`, `isNullable`, and the `Operation` and `SchemaNode` types. The query sweep is driven by this walk over the real spec.
- `tests/support/spec-world.ts`: supplies `seedWorld`, `buildUrl`, `requiredHeadersOf`, `OBJECT_ID` and `World`. `OBJECT_ID` is used in query fixtures.
- `tests/support/contract-data.ts`: supplies `validPayload` and `invalidPayloads`, the contract-derived payload generators.
- `tests/support/http.ts`: supplies `api()` (supertest against the real app) and `authenticateAs(role)`. Importing it boots the app, which registers each enabled module's `translatables`.
- `tests/support/shopper-routes.ts`: supplies `roleReaching`.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module load to prepare the test database.
- `tests/support/paths.ts`: supplies `MODULES_ROOT` and `isDeployed`, used for module-presence gating.
- `tests/support/contract.ts`: imported for side effects via `@tests/contract`.
- `src/modules/locales/tests/factories.ts`: `givenLocale` seeds the locale row.
- `src/modules/users/tests/factories.ts`: `PLAIN_PASSWORD`.
- `tests/support/api.ts`: listed as a neighbor, but no use of it is visible in the shown portion.

## Notes
- A bound violation is only found if the spec declares the bound. The `.max()` itself lives in each list controller's schema, so only a walk over the real routes catches one that was never wired.
- Adding a constrained query parameter to the spec without a matching `QUERY_FIXTURES` entry fails the "has a fixture" test.
- Where the spec format is wrong, the header says to correct the spec, not the validator.
- The header links to `docs/understand/request-input.md#the-rules-behind-the-table`.
