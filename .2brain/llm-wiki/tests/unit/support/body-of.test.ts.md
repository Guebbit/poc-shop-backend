---
source: tests/unit/support/body-of.test.ts
source_sha256: a87d320c4c8fcc769a1a764130ae65c4824202752acc6f59b3f6930edddd931d
context_sha256: 9628a34785f14e131ba1e0e71f66493d91b082c83216725c0ad8efa69de74897
generated_at: 2026-12-14T16:52:08.980528+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/support/body-of.test.ts

## Purpose
Unit tests for the `bodyOf` test helper. They check that `bodyOf` returns a response body only when the status matches the one the supplied per-status schema stands for and the body passes that schema. They also check that it fails with a clear error in every other case.

## Key elements
- `respond(status, body)`: builds a minimal `{ status, body }` response, which is all `bodyOf` reads.
- `SESSION`: the body `{ status: 'ok' }`, which fits `GetHealth200Response`.
- Test cases in the `bodyOf` suite:
  - **Matching status and valid body**: returns the body (`{ status: 'ok' }`).
  - **Wrong status**: a 401 response checked against the 200 schema throws a message matching `/expected 200, got 401.*success/`. It names both statuses and includes the body.
  - **Body the schema rejects**: a 200 response with an extra `extra: 1` field throws.
  - **Schema that isn't a per-status response**: passing `zod.object({})` throws a message matching `/per-status response schema/`.

## Relationships
- Tests `bodyOf`, imported through the `@tests/body-of` alias. The graph neighbor `tests/support/body-of.ts` is presumably what that alias resolves to.

## Notes
- The extra-field case throws only because `GetHealth200Response` (imported from `@api/schemas.zod`) rejects the unknown key. The test doesn't say whether that comes from strict parsing or from something else.
- The wrong-status case uses a body, `{ success: false }`, that doesn't fit the schema. The thrown message is expected to include that body (`success`) and both status codes. The status check is therefore asserted to produce its own error, not a schema-validation one.
- `zod` is imported directly only to build a schema that is not a per-status response.
