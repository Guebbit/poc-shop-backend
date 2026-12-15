---
source: src/modules/users/tests/unit/mark-sessions-ended.test.ts
source_sha256: 1898c90579805c090719d91dd9d6ac7a2b51db5b4b59577fb897035a3acdabfe
context_sha256: 0d3938f1e4d581bce638b13a1740f3b0057111932aff0efedeb3ec3c006ce89c
generated_at: 2026-12-14T14:47:52.966153+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/mark-sessions-ended.test.ts

## Purpose
Unit tests for `markSessionsEnded`, the credentials service function that sets a user's `tokensValidAfter` epoch. The tests pin down two rules: the epoch is set on the loaded document, and it only ever moves forward.

## Key elements
- `holder(tokensValidAfter?)`: test helper that builds a stub `UserDocument` (via `asStub`) with only `tokensValidAfter` set, which is all the function reads.
- `describe('markSessionsEnded')` with three cases:
  - Sets the epoch when the account has none.
  - Moves an older epoch forward to the supplied date.
  - Leaves a later existing epoch unchanged when given an earlier date.

## Relationships
- `src/modules/users/services/credentials.ts`: provides `markSessionsEnded(user, at)`, the function under test.
- `src/modules/users/model.ts`: supplies the `UserDocument` type, imported as a type only.
- `tests/support/stub.ts`: supplies `asStub`, imported through the `@tests/stub` alias. It casts the partial object to `UserDocument`.

## Notes
- No database or real model is involved. The tests mutate a plain stub object and assert on its `tokensValidAfter` field.
- Assertions use `toEqual` on `Date` values.
- Only the "later epoch" case checks the no-backwards guarantee. Equal dates are not tested.
