---
source: src/modules/users/tests/factories.ts
source_sha256: 68e07747c8636d0911d8752c2309ce2a93244bf3206612a7bc7a4472a79c2bf3
context_sha256: 017e322286169e5d2b129582cb1c61048b83d7db22f260332eb75e595b4433e3
generated_at: 2026-12-14T14:42:58.227186+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/factories.ts

## Purpose
Test helpers that persist users to the test database. They sit on top of the plain-payload builder in `../factories`, so there is only one `makeUser` and this file only saves what it returns. Passwords are plain text until the model hashes them on save, so tests authenticate with `PLAIN_PASSWORD`. Defaulted fields are left unset so `createUser()` uses the real schema defaults.

## Key elements
- **Re-exports**: `makeUser`, `PLAIN_PASSWORD` and the `UserOverrides` type come from `../factories`. `userRepository` is the live repository object. Tests should use it for `jest.spyOn` or raw reads and writes, because a wrapper function can't intercept internal calls.
- **Password fixtures**:
  - `REPLACEMENT_PASSWORD` is a compliant password that differs from `PLAIN_PASSWORD`, for change and reset tests.
  - `MINIMAL_PASSWORD` is the shortest password the policy accepts.
  - `PASSPHRASE_PASSWORD` is a long, all-lowercase passphrase.
  - `WEAK_PASSWORD` fails the policy.
- **`createUser(overrides?, role?)`**: inserts a user through `userRepository.create(makeUser(...))` and returns the `UserDocument`.
  - A staff `role` also seeds a tenant membership for `DEPLOYMENT_TENANT_ID` through `seedMembership`.
  - Audience names (checked with `isAudienceName`, e.g. `customer` and `unverified`) write no membership.
  - `customer` gets `verifiedAt: new Date()` unless `overrides` sets it.
  - With no role, no membership is written.
- **`createAdminUser(overrides?)`**: creates the demo `root`-style account, with default email `owner@example.com` and username `owneruser`. It holds the tenant `admin` role and a tenant-less `platform` `operator` membership (`tenantId: null`).
- **`eraseAsScheduled(user)`**: backdates `deletedAt` and `purgeAt`, sets `deletedBy: 'owner'`, then calls the real `eraseScheduledDeletion` with `systemCallerContext('User')`.
- **`eraseAsInactive(user)`**: sets `deletedAt` and `deletedBy: 'reaper'`, reloads the user with `findByIdWithCredentials`, then calls the real `eraseInactive`.

## Relationships
- **`../factories`**: the source of `makeUser`, `PLAIN_PASSWORD` and `UserOverrides`.
- **`../repository`**: `userRepository` is used for every persistence call.
- **`../services/own-account`**: `eraseScheduledDeletion` and `eraseInactive` are the erasure paths the two erase helpers run.
- **`@modules/access/tests/factories`**: `seedMembership` creates role memberships.
- **`@kernel/permissions`**: provides `isAudienceName` and `systemCallerContext`.
- **`@kernel/access/tenant`**: provides `DEPLOYMENT_TENANT_ID`.
- **`@domain-primitives/time`**: provides `DAY_MS`, used to compute the erasure dates.
- **Account contract and integration tests** (`src/modules/account/tests/contract/*` and `src/modules/account/tests/integration/auth-events.test.ts` and `auth-hardening.test.ts`): the neighbor files that depend on this module for user fixtures.

## Notes
- The user document holds no role. Roles exist only as memberships, which `createUser` seeds after the user is created.
- The file's header comment says a unit test for the factories proves each password fixture still serves its purpose when the policy changes.
- The erase helpers store the account as locked or soft-deleted before erasing, which mimics production state.
