---
source: tests/unit/infrastructure/http/ids.test.ts
source_sha256: b5e04176c4d7ea84ffd28b2713cc33fac588909bb7451cc0eb261c5bb1a0c635
context_sha256: de751959f49466f08a09dc721e2504f0a5a15924c7519f17dbbb2fd49f346713
generated_at: 2026-12-14T16:20:18.942038+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/ids.test.ts

## Purpose
Unit tests for the "malformed id" rule in the HTTP layer: a malformed id in a URL path yields the same 404 an unknown id gets, while a malformed id in a body or query yields a 422 `VALIDATION_ERROR` naming the field. It also pins the schema walk that finds id fields in request schemas, since every body and query in the API relies on it finding them all.

## Key elements
- **Fixtures**
  - `OBJECT_ID`: a valid 24-hex ObjectId.
  - `CONTRACT_VALID_NOT_AN_OBJECT_ID` (`'abc'`): accepted by the contract's `Id` schema but never issued by this backend.
  - `idSchema()`: builds the generated-Zod-style `Id` schema (min 1, max 64, regex from `CONTRACT_ID_PATTERN`).
- **Helpers**
  - `makeRequest`: stub `Request` with `params`, `body`, `query` and `is`.
  - `makeResponse`: stub `Response` that captures the status and JSON payload into `sent`.
  - `errorsOf`: reads the `errors` array from the sent payload.
  - `parsedAs`: calls `parseBody` with a throwaway response.
- **`describe('requireId')`**
  - A valid path id is returned and nothing is sent.
  - A path id in capitals comes back in its lower-case stored spelling.
  - A malformed path id gets a 404 `NOT_FOUND` with the module's copy.
  - With `notFound: null` it falls back to `generic.error-not-found`.
  - `notFound` can be a function that builds the message.
  - The `name` option picks which param is read.
  - A malformed body or query id gets a 422 with `details.field`.
  - A missing body id is reported as `validation.required`.
  - The path wins over a conflicting body id.
- **`describe('malformedIdIssues')`**
  - Uses a strict schema with scalar, array, nested-object, array-of-objects and `z.preprocess` (pipe) id fields.
  - Flags ids by dotted path (e.g. `id.1`, `items.1.productId`, `address.id`).
  - Ignores non-id fields.
  - Leaves missing, null or mistyped ids to the schema.
  - Skips fields in an optional already-flagged set.
  - Produces `VALIDATION_ERROR` with the `validation.invalid-format` copy.
  - Finds ids inside unions and intersections.
  - Treats a non-Zod-4 schema, or a schema without the contract pattern, as having no ids.
- **`describe('parseBody with id fields')`**
  - Checks that `parseBody` returns the parsed body when ids are valid.
  - Checks that it answers 422 for a well-formed but foreign id.
  - Checks that a bad id and a bad quantity are reported together, each once.
  - The listing continues beyond what is shown here.

## Relationships
- `src/infrastructure/http/ids.ts`: the module under test (`CONTRACT_ID_PATTERN`, `malformedIdIssues`, `requireId`, `withStoredIds`).
- `src/infrastructure/http/controller.ts`: supplies `parseBody`, which is tested for how it folds id checks into schema validation.
- `src/infrastructure/i18n/index.ts`: supplies `t`, used to build the expected error messages.
- `src/infrastructure/i18n/context.ts`: no visible use in the portion shown; probably relevant to how `t` resolves copy.
- `tests/support/stub.ts`: supplies `asStub`, used to build the `Request`, `Response` and non-schema stubs.

## Notes
- Expected messages are built with `t(...)` rather than hard-coded strings, so the tests follow copy changes.
- `flaggedFields` sorts results with `toSorted()` so the order of issues is not part of the assertion.
- The capital-letters test first asserts that the uppercased id differs from the original, because an id with no letters would pass untouched and prove nothing.
- The response stub also defines `setHeader`, `getHeader` and `removeHeader` as mocks, which the rejection path evidently uses.
