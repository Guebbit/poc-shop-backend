---
source: src/modules/notifications/tests/spec-world.ts
source_sha256: a0525722889bb0391844a646b7750ef92ae938a20ec7b2c87d1195487f4817f1
context_sha256: cd0561669bb0a695a2aa173983f2c6c6c135e29d68699b9147a4719ebd1e0817
generated_at: 2026-12-14T13:12:11.864345+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/spec-world.ts

## Purpose
Declares what the `notifications` module contributes to the sweeps' shared test "world". It seeds one unread notification owned by the account the sweep runs as, so that every `/notifications/...` path has a real record to resolve its ID parameter against.

## Key elements
- `specWorld` (exported, typed `SpecWorldContribution`):
  - `key: 'notificationId'`: the name under which the seeded ID is exposed to the sweeps.
  - `seed(owner)`: calls `createNotification({ userId: String(owner._id) })` and resolves to the new row's `_id` as a string.
  - `pathPrefixes: [/^\/notifications\//]`: the paths this contribution applies to.
  - `personalData: 'notifications'`: a label naming the personal-data category this module's data falls under.

## Relationships
- `./factories` (`src/modules/notifications/tests/factories.ts`): supplies `createNotification`, used to create the seeded row.
- `@tests/spec-world` (`tests/support/spec-world.ts`): supplies the `SpecWorldContribution` type that this file's export conforms to. This file is imported as a type only.

## Notes
- The notification is owned by the sweep's own account (an "own message"), not another user's.
- The header's `@see` reference points to the "what to clean up by hand" section of the modules documentation (`docs/understand/modules-template.md`), which suggests this file is among the things to clean up by hand when the module is removed.
