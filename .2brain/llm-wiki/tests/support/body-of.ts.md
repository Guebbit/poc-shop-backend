---
source: tests/support/body-of.ts
source_sha256: 59b19673fe99c84ba7bd68cf08685626e4d61f8973baa887ccf0a720a750c1ff
context_sha256: 753ab9ec7f5ea0b59e932b2729fe1b75c489e3f51d05fd578c369cf39ee92cf9
generated_at: 2026-12-14T15:57:51.306048+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/body-of.ts

## Purpose
Provides `bodyOf(res, Schema)`, a test helper that reads a journey step's HTTP response through the zod schema the API spec gives for that status. It asserts the status, parses the body, and returns a value typed from the schema, so a journey that reads a field the contract doesn't declare fails to compile.

## Key elements
- `bodyOf(response, schema)`: takes a supertest-like `{ status, body }` and a per-status response schema (e.g. `Login200Response`). It returns `schema.parse(body)`, typed as `zod.infer<TSchema>`.
  - Throws if the schema is not a per-status response schema.
  - Throws if the response status differs from the schema's status. The message includes the expected status, the actual status and the JSON body.
  - Throws if the body fails schema parsing.
- `STATUS_BY_SCHEMA` (module-private): a `Map` from each schema exported by `@api/schemas.zod` to its status code. The status is taken from the export name with the regex `(\d{3})Response$`. Exports whose names don't match are left out.

## Relationships
- Used by the integration journey tests under `tests/integration/journeys/` and by `tests/integration/webhook-read-rule.test.ts` to assert and read step responses.
- `tests/unit/support/body-of.test.ts` is its unit test.
- `tests/support/altcha.ts` and `tests/support/journey-orders.ts` are sibling support helpers in the dependency graph. The file's content shows no direct interaction with them.

## Notes
- The status is never passed explicitly. It is inferred from the schema's export name, so this relies on the generator naming each schema `<Operation><status>Response`.
- Passing an arbitrary zod schema, or a schema without a status in its name, throws instead of parsing.
- The lookup is by schema object identity, so the schema must be the same instance exported from `@api/schemas.zod`.
