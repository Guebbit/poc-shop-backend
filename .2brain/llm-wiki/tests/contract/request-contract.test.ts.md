---
source: tests/contract/request-contract.test.ts
<<<<<<< HEAD
source_sha256: 21f314650bd5b40c95d1ddcc50bfd8885a1c9f957f1926dc27dc4430ab064995
context_sha256: 63b55b843fcf13d5924121da1664999ea281bc71114586354394e0d91a5f37a6
generated_at: 2026-12-14T15:19:28.597215+00:00
=======
generated_at: 2026-12-19T06:27:55.512152+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/contract/request-contract.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Contract-derived request tests. For every write endpoint, the file checks that the API accepts every payload its own `openapi.yaml` contract declares legal and rejects, with 422 and a `Problem` body, what the contract declares illegal. It mirrors the other `tests/contract/*` files, which compare real responses against the spec. It catches validators that are tighter or laxer than the contract. These tests add to the deterministic scenarios in each module's own `tests/factories.ts` (for example `src/modules/locales/tests/factories.ts`).

## Key elements
- **`ownedBy(module, rows)` / `idsOwnedBy(module, ids)`**: keep table rows or operation ids only when `isDeployed(module)`. A checkout without a module then names no operations it lacks.
- **`adminQuery(path)`**: builds an admin-authenticated GET helper that appends a raw query string.
- **`withRealLocale()`**: creates a locale (`givenLocale('qp')`) so `/locales/{locale}/...` routes reach query validation instead of returning 404.
- **`QUERY_FIXTURES`**: maps `"METHOD /path"` to a `request(query)` function for each list route with filters. Most use an admin caller. `GET /account/consultations` uses a `user` caller, and `GET /locales/{locale}/messages` is public.
- **`invalidQueryValues(schema)`**: returns violating values for a query schema. For an `enum` it returns a bogus value. For a `pattern` it returns the first of several garbage strings that fails the regex. For numeric bounds it returns `maximum + 1` and `minimum - 1`. It throws if nothing can violate the schema.
- **`isConstrainedQuery(schema)`**: true when the schema has an `enum`, `pattern`, `maximum` or `minimum`.
- **`QUERY_CASES`**: the (operation, param, value) cases generated from `listOperations()`.
- **`describe('invalid query parameters (contract-derived)')`**:
  - Checks that every constrained query operation has a fixture.
  - Checks that each violating value gets 422.
  - Checks that an undeclared `bogus=1` parameter gets 422.
  - Checks, as a control, that the same request without the parameter is not 422.
- **`STRICT_2XX`**: the set of write operation ids whose relinked legal body must get a 2xx, not merely "not refused". It is built with `idsOwnedBy` for modules such as account, api-keys, locales, notes and users. The write-operation walk over POST/PUT/PATCH (from `listOperations()`) is described in the comments, but its body is cut off in the excerpt I was given.

## Relationships
- `@tests/contract` is imported for its side effects.
- `tests/support/setup-test-db.ts`: `setupTestDb()` sets up the database.
- `tests/support/http.ts`: provides `api()` and `authenticateAs()` for real HTTP calls. Importing it boots the real app, which registers each enabled module's `translatables`.
- `tests/support/contract-data.ts`: provides `validPayload` and `invalidPayloads`, the contract-derived data generators.
- `tests/support/spec-walk.ts`: provides `listOperations`, `isNullable`, and the `Operation` and `SchemaNode` types.
- `tests/support/spec-world.ts`: provides `seedWorld`, `buildUrl`, `requiredHeadersOf`, `OBJECT_ID` and the `World` type.
- `tests/support/customer-routes.ts`: provides `roleReaching`.
- `tests/support/paths.ts`: provides `MODULES_ROOT` and `isDeployed`.
- `src/modules/locales/tests/factories.ts`: provides `givenLocale`.
- `src/modules/users/tests/factories.ts`: provides `PLAIN_PASSWORD`.
- `tests/support/api.ts` and `tests/support/contract.ts` are graph neighbors. `@tests/contract` may resolve to the latter, but that is not confirmed in the visible content.

## Notes
- The header comment lists four drift mechanisms and the right fix for each:
  - A spec format that doesn't describe the field. For example, `imageUrl` uses `format: uri-reference`. Fix the spec, not the validator.
  - `.extend()` on a generated schema replaces a field and drops its constraints. Hand schemas should add refinements and never replace a field.
  - Coercion before validation hides a wrong type. It runs only for `multipart/form-data`.
  - Validating a `.pick()` subset lets an unchecked field reach Mongoose as a CastError (500 instead of 422). Controllers should parse the whole generated body.
- Query-side coverage depends on a hand-maintained `QUERY_FIXTURES` entry for each constrained list route. A test fails if one is missing.
- The "undeclared parameter" suite only runs for fixture keys that exist in the deployed spec (`OPERATION_KEYS`).
- Numeric bounds are checked against the real routes because the bound is our own `.max()` in each list controller's schema.
- See `docs/understand/request-input.md#the-rules-behind-the-table`.
>>>>>>> core
