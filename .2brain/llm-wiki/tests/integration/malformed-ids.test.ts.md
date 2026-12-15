---
source: tests/integration/malformed-ids.test.ts
source_sha256: 5021ebef5647699f998d0f32d3c33de22af9f47ca849aa6abc1d6cb8d134f889
context_sha256: 5fed1253187055cdfb02e13093ccb4146845b2b7e6c47928a082e166a4334e74
generated_at: 2026-12-14T15:43:19.916101+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/malformed-ids.test.ts

## Purpose
A spec-driven integration suite that enforces one rule for malformed ids on every route in `openapi.yaml`. An id in the URL path that isn't this backend's own must return the same 404 as an unknown id. An id in a body or query must return 422 `VALIDATION_ERROR`, with `details.field` naming it. Sites are discovered from the spec through the shared `Id` schema rather than listed by hand, so new routes are covered on their first run.

## Key elements
- `MALFORMED` / `BAD_ID`: values the `Id` schema accepts but the backend never issued. Path tests loop over all of them. Body and query tests use only the first.
- `PATH_SITES`, `BODY_SITES`, `QUERY_SITES`: `[label, operation, parameter or segments]` rows built from `listOperations()` and the `spec-ids` helpers. Multipart operations are excluded from body sites.
- `validBodyFor`: samples one spec-valid body with `fast-check`, using a fixed seed.
- `send`: sends one request as the admin and returns an `Answer` (`status`, `body`).
- `fillParameter`: builds a URL with one path parameter replaced by a URL-encoded value, while `buildUrl` fills the others from the seeded world.
- `BODY_THAT_REACHES_THE_404`: hand-picked bodies for PUT/PATCH on notes and locale translations. A random valid body would hit a 422 before the entity lookup.
- `MUST_COMPARE`: the 7 note and translation path rows. These must have a 404 unknown-id probe and so cannot skip the body comparison.
- `documentedStatuses`: the response codes the spec declares for an operation.
- `echoing`: swaps the unknown `OBJECT_ID` for the malformed value in the unknown-id body. This allows for copy that echoes the id.
- Test groups:
  - A floor-count test asserts the minimum number of path, body and query sites found. The floors are lower when `isDeployed('orders')` is false.
  - Path tests assert the spec documents a 404, that every malformed value gets 404, and that the body matches the unknown-id body once the `withoutInstance` helper has stripped the problem body's instance field from both.
  - Body tests assert the spec documents a 422, and that the response is 422 with a `VALIDATION_ERROR` naming the field.
  - Query tests follow the same pattern as body tests. The file content shown ends partway through them.

## Relationships
- `tests/support/http.ts`: provides `api()` for requests and `authenticateAs()` for the admin caller.
- `tests/support/setup-test-db.ts`: `setupTestDb()` prepares the test database.
- `tests/support/spec-walk.ts`: `listOperations`, `readSpec`, and the `Operation` / `SchemaNode` types.
- `tests/support/spec-ids.ts`: finds id path, body and query sites (`idPathParameters`, `idBodyFields`, `idQueryFields`), and provides `fieldName`, `setPath` and `Segment`.
- `tests/support/spec-arbitraries.ts`: `bodyArbitraryFor` generates valid bodies.
- `tests/support/spec-world.ts`: `seedWorld`, `buildUrl`, `requiredHeadersOf`, `OBJECT_ID` and the `World` type.
- `tests/support/shopper-routes.ts`: `roleReaching` picks the role that can reach an operation.
- `tests/support/problem.ts`: `withoutInstance` is applied to both error bodies before they are compared.
- `tests/support/paths.ts`: `isDeployed` gates the minimum site counts on whether the `orders` module is deployed.
- `tests/support/api.ts`: listed as a graph neighbor, but not directly imported in the visible content.

## Notes
- `@modules/browser` is mocked so `renderHtmlToPdf` returns a stub buffer. The invoice route would otherwise need real Chromium.
- The caller is an admin, or a plain user on routes for the caller's own account. A refusal is therefore the controller's own, not a permission gate.
- If an unknown-id probe returns something other than 404, the body comparison is skipped for that row. This is allowed only for rows outside `MUST_COMPARE`.
- The count assertions exist so the suite can't pass by sweeping nothing if the spec walk stops recognising `Id`.
- Per-test timeouts are 60 seconds.
- See `docs/understand/request-flow.md#a-malformed-id-has-one-answer-per-position`.
