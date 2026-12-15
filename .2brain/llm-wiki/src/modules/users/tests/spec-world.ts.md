---
source: src/modules/users/tests/spec-world.ts
source_sha256: 0061aa67b792af1f612cb9494961d1fb7498a4e260938b71c9d03016ab755174
context_sha256: 0c7b447f775d713e99f3a4e58efd105388bcf8cde8ecdbcf0937d6336f6034c1
generated_at: 2026-12-14T14:47:29.741361+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/spec-world.ts

## Purpose
Declares what the `users` module contributes to the shared "world" used by the sweep tests. It supplies a second, stored account for `{userId}`-style path segments, distinct from the owner account the sweep runs as.

## Key elements
- `specWorld` (exported, typed `SpecWorldContribution`):
  - `key: 'userId'`: the name under which the seeded value is registered.
  - `seed`: creates a user via `createUser` with email `fuzz-target@example.com` and username `fuzz-target`, then resolves to `String(user._id)`.
  - `parameters: ['userId']`: path parameter names this contribution fills.
  - `pathPrefixes: [/^\/users\//]`: paths matching `/users/...` are associated with this contribution.

## Relationships
- `./factories` (`src/modules/users/tests/factories.ts`): provides `createUser`, which `seed` uses to create the account.
- `tests/support/spec-world.ts`: the `@tests/spec-world` import, from which the `SpecWorldContribution` type comes. It defines the contract this file conforms to.

## Notes
- The seeded user is a separate account from the sweep's owner, so the sweep's own account is not the target of `{userId}` requests.
- The seed value is the user's `_id` converted to a string.
- The file header points to `docs/understand/modules-template.md#what-to-clean-up-by-hand`, so this contribution is something to handle by hand when removing the module.
