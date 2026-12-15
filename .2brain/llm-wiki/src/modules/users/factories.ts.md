---
source: src/modules/users/factories.ts
source_sha256: 3accf99854b8784a6f762d0488093f68470f312822e276a7d1bb7862dfe255d4
context_sha256: 690b2eec19a7fe1325b0e5e8f277e7d36223aa5df7034d32f30f64a96356c9f1
generated_at: 2026-12-14T14:35:13.817938+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/factories.ts

## Purpose
Test/seed fixture builder for user rows. It is used by the seed accounts in `scenarios/users.ts` and by any test needing a person. It sets no schema defaults itself (`locale`, `active`, `verifiedAt` are filled by `./model`), so a seeded row reflects what the schema actually does.

## Key elements
- `PLAIN_PASSWORD` (`'Fx7$qLwZ9m!'`): the default password for unpinned fixtures. It is exported so login tests can reuse the same string. It satisfies the signup policy (`CreateUserBody.shape.password`) and is deliberately not in the breached-passwords list (`Password1!` is listed).
- `UserOverrides`: the fields a caller may pin. It is derived from the generated `User` type via `OverridesFor<User>`, minus `verifiedAt`, `analyticsConsentAt`, `purgeAt` and `role`. It adds fields that never reach the wire, or are not in the contract:
  - `password`
  - `deletedBy`
  - `purgeAt`
  - `twoFactorMethods`
  - `authenticatorEnabledAt`
  - `twoFactorBackupCodes`
  - `twoFactorBackupCodeSalt`
  
  It also re-adds `verifiedAt` and `analyticsConsentAt` as `Date | string`.
- `UserFixture`: `Partial<UserDocument>` with a required `_id`. It is ready for `userRepository.create`.
- `makeUser(overrides)`: builds the fixture.
  - Identity comes from `identityOf({ id, createdAt, updatedAt })`.
  - Defaults are `username: 'testuser'`, `email: 'user@example.com'` and `password: PLAIN_PASSWORD`.
  - The remaining overrides are passed through `stripUndefined`. The date-like fields `deletedAt`, `twoFactorEnabledAt`, `verifiedAt`, `analyticsConsentAt` and `termsAcceptedAt` are normalized with `toDate`.

## Relationships
- Imports `identityOf`, `toDate` and `OverridesFor` from `src/infrastructure/persistence/factories.ts`.
- Imports `stripUndefined` from `src/infrastructure/object-guards.ts`.
- Imports the `User` type from `src/types/index.ts` and the `UserDocument` and `TwoFactorMethodRecord` types from `src/modules/users/model.ts`.
- `scenarios/users.ts` uses it for seed accounts, and `scenarios/flows/shop-history.ts` is a related scenario consumer.
- Its tests are `src/modules/users/tests/unit/factories.test.ts`, `src/modules/users/tests/unit/schema-contract.test.ts` and `src/modules/users/tests/integration/repository.test.ts`. `src/modules/users/tests/factories.ts` is a neighboring test helper.

## Notes
- The password stays plaintext. `userSchema`'s pre-save hook hashes it, so a hash written by a fixture would drift from that hook.
- There is no `role` override because the document holds no role, only a membership does. A fixture that needs a role calls `assignRole`/`assignDefaultRole` from `@modules/access` with the id that `makeUser` returns.
- Anything not passed is left undefined and falls to the schema default.
