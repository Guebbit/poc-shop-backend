---
source: tests/unit/scripts/contracts/response-headers.test.ts
source_sha256: 7c39d7a7bd6d052d946de4487b93c8685aaae189c468155170c56f158ba067c2
context_sha256: e204cf7f896e61a1daed1304de9147a9f757c759144af8857c7f060cec130551
generated_at: 2026-12-14T16:41:32.681655+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/response-headers.test.ts

## Purpose
Unit tests for the two post-bundle OpenAPI steps in `scripts/contracts/response-headers.ts`: `withAppLevelHeaders` and `withIdempotentReplay`. These steps stamp response headers that no operation declares by hand. The tests use small hand-built bundled documents. They check the stamping rules, not any real operation.

## Key elements
- `HEADERS` – the root `x-app-level-headers` map used by the cases (`x-request-id` → `RequestId`, `Cache-Control` → `CacheControl`).
- `bundle(root?)` – builds a minimal document with a plain GET, a GET that declares its own `cache-control`, a `$ref` 404, and a shared `NotFound` component. Passing `{}` as `root` omits the root map.
- `applied(step, document)` – runs a step that mutates in place and returns the document.
- `writes(created)` – builds a document with a keyed POST (which has an `IdempotencyKeyHeader` parameter) and a plain POST. Both reference the shared `Conflict` and `TooManyRequests` responses.
- `REPLAYED` – the `$ref` to `#/components/headers/Idempotent-Replayed`.
- `describe('withAppLevelHeaders')` checks that:
  - Each root header is declared on every inline response and on every shared component response.
  - A header the response already declares is kept, matched case-insensitively. A `$ref` response is not touched.
  - `ETag` is not stamped on `put` or `patch` responses, but it is on `get`. Those write responses end up with `headers: {}`.
  - The `x-app-level-headers` root key is removed afterwards.
  - A document with no such map makes the step throw an error mentioning `x-app-level-headers`.
- `describe('withIdempotentReplay')` checks that:
  - `Idempotent-Replayed` is added to every inline response of a keyed operation, and to nothing else.
  - A keyed `$ref` is repointed to a `<Name>Replayable` twin that carries the header. A non-keyed `$ref` keeps pointing at the untouched original.
  - A 429 stays a plain `$ref`, and no `TooManyRequestsReplayable` is created.
  - The twin is a deep clone, so its `headers` object is not the original's.
  - An operation that uses `RequiredIdempotencyKeyHeader` is stamped as well.
  - A keyed `$ref` that does not name an inline shared response throws `POST /keyed: \`NoContent\` is not an inline shared response`.

## Relationships
- Tests `withAppLevelHeaders` and `withIdempotentReplay`, imported from `scripts/contracts/response-headers.ts`.
- Imports the `OpenApiDocument` type from `scripts/contracts/openapi-document.ts`. It is used only to type the fixtures.
- Uses `asStub` from `tests/support/stub.ts`, imported as `@tests/stub`. It casts the partial fixture objects to `OpenApiDocument`.
- No direct reference to `src/infrastructure/security/reencrypt.ts` appears in this file. The only link is through the dependency graph.

## Notes
- Both steps mutate the document they are given, so the tests inspect the document after the call and do not use a return value.
- The `Idempotent-Replayed` tests treat a 429 as outside the idempotency ledger, according to the test titles. The 429 is left plain for that reason.
