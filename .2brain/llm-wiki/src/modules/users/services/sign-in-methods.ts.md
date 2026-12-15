---
source: src/modules/users/services/sign-in-methods.ts
source_sha256: 8f7bec960413c3d96a8c2ef44bdb22265de84a8b15e5c2c4e2ff3891733aef26
context_sha256: fc83364069ad928a48bfaffeed8122777b439e140bd7e9129a8250986f373db4
generated_at: 2026-12-14T14:41:55.572488+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/sign-in-methods.ts

## Purpose
Builds the `signInMethods` section of the account data export. It reports which ways into an account exist (linked OAuth providers and enrolled second factors) as facts about the account, never as secrets that could open it. It is a separate section because linked provider identities count as personal data for GDPR access requests (Art. 4(1), Art. 15), but they sit on the User document behind `select: false`, so the `profile` section does not include them.

## Key elements
- `exportSignInMethods(userId)`: returns `Promise<ExportSignInMethods | undefined>`.
  - `providers`: one entry per linked OAuth account, with `provider`, `providerId` and `connectedAt` as an ISO string.
  - `twoFactor`: the second-factor methods that have an `enrolledAt`, each as `{ method, enrolledAt }` with `enrolledAt` as an ISO string. Factors whose setup was abandoned (no `enrolledAt`) are dropped because they never guarded a login.
  - Returns `undefined` if the user is not found. The export assembly then omits the section, and the `profile` section is what answers the 404.

## Relationships
- `src/modules/users/repository.ts`: the file imports `userRepository` from it and calls its `findByIdWithCredentials(userId)` to load the user, including the fields hidden by `select: false`.
- `src/types/index.ts` (imported as `@types`): supplies the `ExportSignInMethods` return type.
- `src/modules/users/tests/integration/sign-in-methods.test.ts`: the integration test for this file.
- `src/modules/users/module.ts`: a graph neighbor. The file content does not show how the two interact, though the doc comment says the assembly omits the section when the account is gone.

## Notes
- The module doc lists what is never exported: second-factor secrets, codes in flight and their delivery state, backup code digests, and the password hash. The mapping copies only the fields named above, so any new field has to be added to it deliberately.
- Further context is in `docs/modules/users.md#what-this-module-adds-to-the-data-export`.
