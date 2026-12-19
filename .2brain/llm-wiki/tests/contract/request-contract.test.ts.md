---
source: tests/contract/request-contract.test.ts
generated_at: 2026-12-19T12:31:12.393787+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/request-contract.test.ts

## Purpose
Contract-derived request tests for every write endpoint: the API must accept every payload its own `openapi.yaml` contract declares legal and reject exactly what it declares illegal. It is the request-side mirror of the other `tests/contract/*` files, which compare real responses against the spec. It also sweeps constrained query parameters on list routes. It guards against drift between the spec and the validators.

## Key elements
- **`validPayload()` / `invalidPayloads()`** (from `@tests/contract-data`): generate contract-derived inputs. A valid payload is expected to get 2xx, which catches a validator tighter than its contract. Each invalid payload is expected to get 422 with a `Problem` body, which catches a validator laxer than its contract.
- **`setupTestDb()`** and `beforeEach(seedStartingRates)`: set up the test DB and seed tax rates before each test.
- **`ownedBy(module, rows)`** and **`idsOwnedBy(module, ids)`**: keep table entries or operation ids only when `isDeployed(module)` is true. A checkout without a module then names no operation it lacks.
- **`adminQuery(path)`** and **`adminQueryWith(path, base)`**: build admin-authenticated GET helpers that append a query string. The second also sends required base parameters.
- **`withRealLocale()`**: creates a locale (`'qp'`) so `/locales/{locale}/...` routes reach their own query validation instead of returning 404.
- **`QueryFixture`** and **`QUERY_FIXTURES`**: map `"METHOD /path"` to a function that sends a real request with the given query appended. Some entries use different auth, such as a `user` for `/account/consultations`, or none for the public `/locales/{locale}/messages`.
- **`invalidQueryValues(schema)`**: returns violating values for a query schema. That is a non-enum string for an `enum`, a string the regex refuses for a `pattern`, and `maximum + 1` or `minimum - 1` for numeric bounds. It throws if no violating value can be found.
- **`isConstrainedQuery(schema)`**: true when the schema has an `enum`, `pattern`, `maximum` or `minimum`.
- **`QUERY_CASES`**: built from `listOperations()`. It holds one case per (operation, constrained query parameter, violating value). It feeds the `describe('invalid query parameters …')` block, which is where the visible content ends.

## Relationships
- `tests/support/http.ts` (`@tests/http`) provides `api()` and `authenticateAs()` for real HTTP calls. Its import boots the real app, which registers each enabled module's translatables.
- `tests/support/spec-walk.ts` provides `listOperations`, `isNullable`, `Operation` and `SchemaNode` for walking the OpenAPI spec.
- `tests/support/spec-world.ts` provides `seedWorld`, `buildUrl`, `requiredHeadersOf`, `OBJECT_ID` and `World` for seeding data and building URLs.
- `tests/support/contract-data.ts` generates the valid and invalid payloads.
- `tests/support/setup-test-db.ts` provides the DB lifecycle.
- `tests/support/paths.ts` provides `MODULES_ROOT` and `isDeployed`, which gate module-specific cases.
- `tests/support/shopper-routes.ts` provides `roleReaching`.
- `tests/support/contract.ts` is imported for its side effects.
- Module factories: `givenLocale` (`src/modules/locales/tests/factories.ts`), `seedStartingRates` (`src/modules/tax-rules/tests/factories.ts`) and `PLAIN_PASSWORD` (`src/modules/users/tests/factories.ts`).
- `tests/support/api.ts` is a graph neighbor, but the visible portion shows no direct use of it.

## Notes
- The header comment lists four drift mechanisms and their fixes:
  - A spec format that does not describe the field: fix the spec, not the validator.
  - `.extend()` on a generated schema replaces a field and drops its constraints.
  - Coercion applied only for `multipart/form-data` hides wrong types.
  - Validating a `.pick()` subset lets a CastError surface as a 500 instead of a 422.
- This test data is additive to each module's own `tests/factories.ts` (for example `src/modules/locales/tests/factories.ts`), which keep the deterministic scenarios.
- Query bounds are each list controller's own `.max()` code, so only a walk over the real routes can find one that was never wired.
- Further background is in `docs/understand/request-input.md#the-rules-behind-the-table`.
