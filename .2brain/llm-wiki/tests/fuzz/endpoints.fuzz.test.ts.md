---
source: tests/fuzz/endpoints.fuzz.test.ts
source_sha256: 06fed27c5e345581d704d5af8b36b8c320bf3a2ad24e194fbd3e2d33c9df4590
context_sha256: 683e84296658e2000bb0eef5f006545bfda0869910e213eafed3677a322b8b4c
generated_at: 2026-12-14T15:32:42.485605+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/fuzz/endpoints.fuzz.test.ts

## Purpose

Spec-driven fuzz suite (L5) that walks every operation declared in `openapi.yaml` and sends spec-valid but hostile requests to the real app. For each operation it asserts that the response is never a 5xx and that it matches the contract, status included. Because discovery goes through `listOperations()`, a new route is fuzzed on the next run with no test changes. It is built on `fast-check`, supertest and the repo's own contract judge rather than an external tool such as `schemathesis`.

## Key elements

- `SEED`: read from `RANDOM_DATA_SEED` or rolled randomly, and always logged with `console.log` so a failure can be reproduced.
- `OPERATIONS` / `FUZZABLE`: all operations from `listOperations()`, and the subset that is not multipart.
- `describe('the spec walk itself')`: sanity checks that more than 40 operations are found, that `unsupportedKeywords()` and `ungeneratablePatterns()` are empty, and that only a minority (but at least one) of operations are multipart.
- `fuzzAs(operation, bearer, world, runs, check, variant)`: builds the URL from the seeded world, draws a body and query string with `fast-check`, sends the request with `Accept-Language: en` and the operation's required headers, and passes each response to `check`. It runs under `fc.assert` with `SEED`, `numRuns: runs` and `endOnFailure: true`.
- `BodyVariant`, `jsonBody`, `mergePatchBody`: pick which declared request body to send (JSON, or `application/merge-patch+json` for PATCH).
- `neverCrashesOffContract`: asserts status < 500, then calls `assertResponseMatchesContract` directly inside the property so `fast-check` can shrink failures.
- `REFUSED_CALLER_RUNS`: a quarter of `FUZZ_RUNS_PER_OPERATION`, at least 1, used for the unauthenticated runs.
- `describe.each` over `FUZZABLE`: one block per operation with three cases: as admin, as a plain customer, and with no credentials. The no-credentials case also requires 401 where `operation.requiresAuth` is true.
- `MERGE_PATCH_FUZZABLE`: the start of a merge-patch variant section for PATCH operations. The rest of the file is not shown.
- Header comments also describe a second `describe.each` that sends multipart operations' bodies as `application/x-www-form-urlencoded`, which the 415 guard must refuse.

## Relationships

- `tests/support/spec-walk.ts`: supplies `listOperations`, `unsupportedKeywords`, `ungeneratablePatterns` and the `Operation` and `SchemaNode` types.
- `tests/support/spec-arbitraries.ts`: `bodyArbitraryFor` and `queryArbitraryFor` generate the hostile inputs.
- `tests/support/spec-world.ts`: `seedWorld`, `buildUrl` and `requiredHeadersOf` create real rows so path and id parameters resolve past a 404.
- `tests/support/response-contract.ts`: `assertResponseMatchesContract` is the response judge.
- `tests/support/http.ts`: `api` and `authenticateAs` provide the supertest client and the admin and user callers.
- `tests/support/setup-test-db.ts`: `setupTestDb()` sets up the database.
- `tests/support/knobs.ts`: `FUZZ_RUNS_PER_OPERATION`, the `TEST_FUZZ_RUNS` knob.
- `tests/support/file-sandbox.ts`: `emptyFileSandbox` runs after each test.
- `src/modules/account/services/export.ts`: `settleInlineExports` is awaited in `afterEach`, so the file written after a fuzzed `POST /account/export` returns `202` is finished before the sandbox is emptied.
- `src/infrastructure/runtime/readiness.ts`: `markServerListening()` is called once at load.
- `tests/support/api.ts`: listed as a neighbor, but this part of the file does not import it directly.

## Notes

- `@modules/browser` is mocked with a stub `renderHtmlToPdf` that resolves a small buffer. This lets the invoice route render a real order instead of returning 500 for a missing Chromium.
- `markServerListening()` is needed because `GET /readyz` returns 503 until the real boot marks the process listening, and that boot never runs under `NODE_ENV=test`. Without it the "no 5xx" invariant would fail on every run.
- The seed is rolled per run on purpose, since a pinned seed would test the same requests forever. The logged seed is what makes a failure reproducible.
- The suite deliberately imports `assertResponseMatchesContract` directly rather than `@tests/contract`, whose automatic `afterEach` would judge the same responses a second time.
- The FILE half of multipart operations is not fuzzed here (see `tests/integration/upload-security.test.ts`), and a test asserts that the skipped count stays small.
- Each case has a 120 s timeout. Runs per operation default low in `npm run test` and are larger in the nightly `github/workflows/fuzz.yml`.
- If `unsupportedKeywords()` or `ungeneratablePatterns()` is non-empty, the generators would stop constraining fields and the suite would pass while testing nothing. Teach the builder, or register a sample in `tests/support/pattern-samples.ts`.
