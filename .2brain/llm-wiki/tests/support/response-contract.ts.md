---
source: tests/support/response-contract.ts
source_sha256: 2a10c52bf6e4776dd7968843eb94f8891268d0960e1f4ad309240fc50aac28c5
context_sha256: 92cefee430efb8785553f1cccb12a38d410eacd48295b8e86dbe4243d2becc7e
generated_at: 2026-12-14T16:04:29.540360+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/response-contract.ts

## Purpose
Judges one captured HTTP response (a supertest `Response`) against what `openapi.yaml` declares for its operation and status. It uses the per-status Zod schemas that orval generates (e.g. `Login200Response`, `Login422Response`), so success and error bodies are each checked against their own exact shape. It also enforces several cross-cutting rules: problem media type, no nulls, no PUT validators, real ETags, and documented error codes.

## Key elements
- `assertResponseMatchesContract(response)` – the main entry point. It throws a plain `Error` when a status is undocumented for a matched operation or the body doesn't fit. An undeclared path returns without throwing. It first runs `assertProblemMediaType` and `assertNoPutValidator`.
- `undocumentedCodes(operationId, status, body)` – returns the codes in an error body's `errors[]` that are neither app-scoped in the catalogue nor listed in the operation's `x-error-codes` for that status.
- `nullPathsIn(value, at)` – returns the dotted paths where a JSON value holds `null`. Responses should never carry `null`; an unset value is an absent key. It also covers free-form objects that the generated schemas accept whole.
- `isPackedRuleOperand(operationId, path)` – the one allowed exception to the no-null rule. It matches a `deletedAt` null inside packed permission rules (`abilities.tenant|platform.N.2.deletedAt`) on session answers only: `login`, `loginTwoFactor`, `loginRestore`, `getAccount`, `requestEmailChange`, `refreshToken`.
- Internal helpers:
  - `DECLARED_ROUTES` is a method and regex table built once from `listOperations()`.
  - `operationFor` resolves method and path to an operation id. The match with the fewest `{param}` segments wins, so a literal path beats a templated sibling.
  - `schemaFor` looks up `<PascalCase(operationId)><status>Response` in the generated schema module.
  - `assertProblemMediaType` requires `application/problem+json` on error answers that have a JSON body. `text/*` and empty bodies are skipped.
  - `assertNoPutValidator` rejects `ETag` or `Last-Modified` on PUT answers (RFC 9110 §9.3.4).
  - `assertWriteTagIsReal` requires that a non-GET/HEAD `ETag` match the API's own `"<counter>.<digest>"` shape and be documented by the operation (`x-versioned`).
- Spec indexes built once at load: `REQUIRED_HEADERS`, `ERROR_CODES`, `DECLARED_HEADERS`.

## Relationships
- `tests/support/spec-walk.ts` supplies `listOperations`, `requiredResponseHeaders`, `declaredResponseHeaders`, `errorCodeIndex` and the `HttpMethod` type. These define what the spec declares.
- `tests/support/contract.ts` calls `assertResponseMatchesContract` from one shared `afterEach`.
- `tests/fuzz/endpoints.fuzz.test.ts` calls it directly, once per generated request. A mismatch then throws inside the `fast-check` property and shrinks to the smallest failing input.
- `tests/unit/support/response-contract.test.ts` is the unit test for this module.
- `tests/fuzz/negative.fuzz.test.ts`, `tests/support/schema.ts` and `src/modules/account/tests/contract/shop.contract.test.ts` are graph neighbors. The visible part of the file shows no direct interaction with them.

## Notes
- The schemas come from the orval-generated `@api/schemas.zod` module. They reject unknown fields because of `strict.response`, rather than stripping them.
- Redirects and binary bodies (a 302, the invoice PDF) need no special-casing. orval emits `zod.unknown()` for responses without a JSON schema, which accepts anything.
- `responseSchemaModule` is `{ ...responseSchemas }` so it can be indexed by a runtime-computed name without a cast.
- `assertProblemMediaType` and `assertNoPutValidator` run for every path, declared or not, so the catch-all 404 and the 405 are covered.
- The spec tables are computed once at import time, on the assumption that the spec doesn't change mid-run.
