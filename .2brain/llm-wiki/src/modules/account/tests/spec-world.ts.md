---
source: src/modules/account/tests/spec-world.ts
source_sha256: 513eba02bee4c6b14631d7b4dfeaf0832399f9b6b499e63e41342c4b868a7a36
context_sha256: 5424462ee66df26e32277491e910e2320af8df8fdb63f084a5e56f8ba4750e4c
generated_at: 2026-12-14T11:57:01.053428+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/spec-world.ts

## Purpose
Declares what the `account` module contributes to the shared "spec world" used by the sweeps (test runs that exercise routes as a signed-in account). It supplies a live session of the account the sweep runs as. That session fills `{sessionId}` path parameters and backs every `/account/sessions` path.

## Key elements
- `specWorld` (exported `SpecWorldContribution`):
  - `key: 'sessionId'`: the name under which the seeded value is stored.
  - `seed(owner)`: plants a second session for `owner.id` with a random UUID. It uses `plantSession` in the mode returned by `getSessionMode()`, then resolves to `String(row.familyId)`.
  - `parameters: ['sessionId']`: the path parameter names this contribution fills.
  - `pathPrefixes: [/^\/account\/sessions\//]`: the paths this contribution applies to.
  - `personalData: 'sessions'`: the personal-data category this contribution declares.

## Relationships
- `src/modules/account/session/config.ts`: provides `getSessionMode()`, so the seeded session matches the mode the suite runs in.
- `src/modules/account/tests/factories.ts`: provides `plantSession`, which inserts the session row.
- `tests/support/spec-world.ts`: defines the `SpecWorldContribution` type (imported through the `@tests/spec-world` alias) that this file implements.

## Notes
- The session is separate from the one the sweep signs in with, so revoking it does not log the caller out.
- The mode matters because session listing and revocation only look at rows in the current mode.
- The seeded value is the session's `familyId`, not a row id.
- The module doc's `@see` points to the "what to clean up by hand" section of `docs/understand/modules-template.md`, so removing the `account` module involves cleaning up this contribution by hand.
