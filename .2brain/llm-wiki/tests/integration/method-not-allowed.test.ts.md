---
source: tests/integration/method-not-allowed.test.ts
source_sha256: 78fdbb68ad4340421c07ca7468f6fac6ffee7d8be18d07d29623c35937407406
context_sha256: ea1051d525ee7515684781cdaf57937a5e2e640c12df043a4ce2cbc6dd4b7007
generated_at: 2026-12-14T15:43:37.413216+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/method-not-allowed.test.ts

## Purpose
Integration test, run through the real app, for HTTP method handling. A known path called with an undeclared method must answer 405 with an `Allow` header and a `METHOD_NOT_ALLOWED` problem+json body. An unknown path must still answer 404, and CORS preflight, HEAD and OPTIONS must keep working (RFC 9110 §15.5.6).

## Key elements
- `setupTestDb()`: sets up the test database for the file.
- `ALLOWED_ORIGIN`: the first entry of `NODE_CORS_ORIGIN`, defaulting to `http://localhost:8080`. It matches how `cors.test.ts` reads the value.
- `ALL_METHODS`: `get`, `post`, `put`, `patch` and `delete`, the verbs the spec can declare.
- `PATHS`: one row per path in the spec, built from `listOperations()`. Each row holds the path, a representative operation and the methods that path declares. Because it is derived from the spec, new paths are swept without any list to update.
- **Wrong method on a known path**: `DELETE /config` gives 405, `Allow: GET, HEAD, OPTIONS`, code `METHOD_NOT_ALLOWED`, type `application/problem+json`, and `title`/`status` fields.
- **Spec sweep** (`it.each(PATHS)`, 60s timeout):
  - It authenticates as admin, seeds a world and builds the URL.
  - It calls every undeclared method and expects 405.
  - It expects `Allow` to be the declared methods, plus `HEAD` if `get` is declared, plus `OPTIONS`, sorted and joined with `, `.
- **Sweep sanity checks**: more than 40 paths are walked. `seedWorld` returns exactly the keys for the installed modules, with `userId` always present.
- **"What stays as it was"**: `/nope` gives 404 for GET and DELETE. A preflight on `/config` gives 204. `HEAD /livez` gives 200.
- **OPTIONS behaviour**:
  - `Allow` and `Accept-Patch` (`application/merge-patch+json`) appear where a path has PATCH, such as `/notes/:id` and `/users/:id`.
  - A literal path wins over its templated sibling, for example `/notes/search` and `/locales/apps`.
  - The 204 has no `Content-Length`.
  - `Allow` is the same for a refused, an allowed and an absent `Origin`.
  - A real preflight keeps its `access-control-*` headers.
  - A plain OPTIONS on an unknown path gives 404, while a preflight there gives 204.
  - `Allow` lists `OPTIONS` on both the OPTIONS 204 and the 405, with the same set.

## Relationships
- `tests/support/http.ts`: provides `api()` (the request client) and `authenticateAs('admin')` (user plus bearer token).
- `tests/support/setup-test-db.ts`: `setupTestDb()` prepares the database.
- `tests/support/spec-walk.ts`: `listOperations`, `HttpMethod` and `Operation` enumerate the spec's operations.
- `tests/support/spec-world.ts`: `seedWorld` seeds rows for the installed modules, and `buildUrl` fills in path parameters with those ids.
- `tests/support/paths.ts`: `isDeployed(module)` decides which world keys are expected.
- `src/modules/users/tests/factories.ts`: `createUser` supplies the user used to seed the world.
- `tests/support/api.ts`: listed as a neighbor, but not imported directly here. The `@tests/http` alias reaches the HTTP helpers.

## Notes
- The 405 guard lives in `src/app/routes.ts` and runs before module auth on literal paths and shadowed templates. That is why the sweep authenticates as admin. A templated path with no more specific sibling reaches the router's auth first, so an anonymous caller would get a 401.
- The expected world keys depend on which modules are deployed (`account`, `addresses`, `delivery`, `returns`, `stock-alerts`, `wishlist`, `cart`, `notes`, `notifications`, `orders`, `payments`, `products`). The test is meant to catch a seeder that goes unfound, since that would make the sweep test less.
- The `PATHS.length > 40` assertion guards against a sweep that finds nothing and passes by testing nothing.
