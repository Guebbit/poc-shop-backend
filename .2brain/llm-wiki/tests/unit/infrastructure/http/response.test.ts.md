---
source: tests/unit/infrastructure/http/response.test.ts
source_sha256: 3d0566cf64e40cc740d0f76b8614b6eafc71b3a451fe8d24cfa9329924010226
context_sha256: a5967e36cd8fb54d9df3050ff947efb292ae94e1e6e108d7bb1b4a365b3ead01
generated_at: 2026-12-14T16:25:00.045672+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/response.test.ts

## Purpose
Unit tests for the HTTP response envelope in `src/infrastructure/http/response.ts`. The header comment frames these rules as the API's public dialect: `errors` is never empty on a failure, `code` is what clients branch on while `message` is what they display, and status is written both as HTTP status and in the body so the two cannot disagree. Several tests exist specifically to stop a well-meaning simplification from dropping one of these guarantees.

## Key elements
- **`generateSuccess` tests**
  - Plain objects and primitives pass through unchanged, with no Mongo normalization.
  - Status defaults to 200 and an explicit status is honoured.
  - The runtime keys are exactly `data`, `status` and `success`, with no `errors` key.
  - An `undefined` `data` key is kept rather than dropped.
- **`generateRateLimited` tests**
  - Produces a 429 with code `RATE_LIMITED`, the translated `generic.error-rate-limited` text, and `details.retryAfter`.
  - Caller-supplied code, message and details are kept, but the wait value overrides a clashing `retryAfter`.
- **`generateReject` tests**
  - String errors become structured items. Provided structured items are preserved. Mixed lists of strings and items are normalised.
  - With no arguments it defaults to status 400 ("Bad Request"). With no errors it synthesises a fallback item.
  - A table-driven test pins the top-level `message` title per status via both `generateReject` and `resolveErrorTitle`. The two catch-alls are 499 → "Client Error" and 599 → "Server Error".
  - The same title is returned regardless of the caller's errors.
  - A second table pins the fallback `errors[0].message` to the matching `generic.*` locale key through `t()`.
  - A third table pins the status → `code` mapping, UPPER_SNAKE of the RFC 9110 name, and checks each code exists in `ERROR_CODES`.
  - Every derived code must have a locale key named `generic.error-<code-kebab>`.
  - Status 503 gets its own code (`SERVICE_UNAVAILABLE`). Any other 5xx, such as 502 or 599, collapses to `INTERNAL_SERVER_ERROR`.
  - A 499 is `CLIENT_ERROR`, which pins the `>= 500` boundary. Uncatalogued 4xx statuses such as 418 and 410 are also `CLIENT_ERROR`.
  - The result always has a present-but-undefined `data` key.
- **`codeFor(status)`** — a local helper returning `generateReject(status, ['y']).errors[0].code`.
- **Imported but not exercised in the visible portion:** `fieldError`, `successResponse`, `createdOrOk`, `createdResponse`, `noContentResponse`, `acceptedResponse`, `rejectResponse` and `makeResponseStub`. These are presumably covered in the rest of the file.

## Relationships
- **`src/infrastructure/http/response.ts`** is the module under test. It supplies all the generators and the `resolveErrorTitle` and response helpers.
- **`src/infrastructure/i18n/index.ts`** supplies `t` and `translator`. Tests compare fallback messages against `t(key)` and use `translator('it')` to confirm Italian texts differ from the English ones.
- **`src/infrastructure/i18n/context.ts`** is a graph neighbor. Nothing in the visible portion uses it directly.
- **`tests/support/express.ts`** supplies `makeResponseStub`, imported via the `@tests/express` alias. It is a chainable `status().json()` Express response stub, used by the Express-facing helper tests.
- **`@api/error-codes`** supplies `ERROR_CODES` and the `ErrorCode` type.

## Notes
- The top-level `message` stays in English (AIP-193), while `errors[0].message` is translated.
- Only 4xx/5xx statuses without a catalogued code get a title or code from the catch-all rules. 418 has the title "I'm a Teapot" but the code `CLIENT_ERROR`.
- Coverage is deliberately exhaustive for mapped statuses. The comments argue that partial coverage is worse than none, because an unasserted wording still reaches clients on every failure.
