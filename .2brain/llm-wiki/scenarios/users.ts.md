---
source: scenarios/users.ts
source_sha256: b2da12bef2259191ef24bf1b116c2e0a96ae5e32c03fed6515117fcfe0c54d58
context_sha256: bd6452858f76105dffaf9ca1d652654dc2dcc4c5df03c8801dc656a963920c6c
generated_at: 2026-12-19T10:36:29.344365+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/users.ts

## Purpose
Seeds the `users` collection of the demo dataset. It builds user rows for every named persona account in `shared/scenarios/personas.generated.yaml` (root, customer, one account per newer tenant role, staff) and for ten further filler customers. The filler customers exist so the flow runner can vary order history across more than one shopper.

## Key elements
- `SEED_CUSTOMER_IDS`: exported map of ten customer names (`amelia` … `isla`) to deterministic ids. These come from `seedCustomerId(index)`, a fixed-prefix hex id. The ids are not time-based `ObjectId`s, so reseeding stays idempotent.
- `SEED_CUSTOMER_EMAILS`: exported map of the same keys to `<username>@example.com`.
- `seedNamedUsersCollection()`: exported. Seeds only the named persona accounts, with no filler customers.
- `moduleFixture`: exported `{ seed: seedUsersCollection }`, this module's entry in the `shop` fixture table. `seedUsersCollection` seeds the named accounts plus the customers.
- `userOf(name)` (internal): builds one persona row with `makeUser`. It takes the username and state flags from `personas.accounts`, and the id and credentials from `@scenarios/accounts`. State flags map as follows:
  - `verified` sets `verifiedAt`.
  - `active: false` sets `active: false`.
  - `pendingEmail` sets `pendingEmail`.
  - `analyticsConsent` sets the consent flag and its date.
  - `authenticator` arms TOTP via `armedAuthenticator`.
  - `twoFactor` arms email 2FA via `emailTwoFactor`.
  - Every persona is stamped with Terms acceptance (`termsVersion()`).
- `armedAuthenticator(userId)` (internal): enrolls a TOTP method whose entry `_id` is the user id. The secret is `SEED_STAFF_TOTP_SECRET`, encrypted with `encryptTotpSecret`.
- `emailTwoFactor()` (internal): enables an email 2FA method. It stores hashed `SEED_TWO_FACTOR_BACKUP_CODES` under a per-process salt from `generateBackupCodeSalt()`.
- `namedUsers` and `customerUsers` (internal): the two fixture arrays, concatenated into `userFixtures`. `customerUsers` are verified, active accounts built from `CUSTOMER_NAMES`.

## Relationships
- `scenarios/accounts.ts`: supplies `SEED_IDS`, `seedCredentials`, `SEED_TWO_FACTOR_BACKUP_CODES` and `SEED_STAFF_TOTP_SECRET`. Other seed files rely on the same ids.
- `scenarios/personas-schema.ts`: supplies `personas`, `PERSONA_NAMES` and the `PersonaName` type that drive `userOf`.
- `scenarios/seed.ts`: supplies `insertIfAbsent` and `SeedOutcome`. Every row is written to `userRepository` through it.
- `scenarios/blank.ts`: calls `seedNamedUsersCollection` (its `seedBlank`).
- `scenarios/flows/shop-history.ts`: reads `SEED_CUSTOMER_IDS` and `SEED_CUSTOMER_EMAILS`. It signs in as the customers with `makeUser`'s default password.
- `src/modules/users/factories.ts`: provides `makeUser` and the `UserOverrides` type.
- `src/modules/users/repository.ts`: provides `userRepository`, the write target.
- `src/modules/account/consent-record.ts`: provides `termsVersion()`.
- `src/modules/account/two-factor/backup-codes.ts` and `totp.ts`: provide backup-code hashing and salt generation, and TOTP secret encryption.
- `public/images/seed/README.md`: related to the seed avatar images.
- `tests/integration/scenarios/shop.test.ts`: an integration test linked to the shop scenario.

## Notes
- `moduleFixture` is picked up by `npm run regenerate` into the module fixture table (`scenarios/module-fixtures.ts`). Deleting this file removes the entry.
- The filler customers are not in `@scenarios/accounts` and carry no login promise. They use `makeUser`'s default password.
- No customer is seeded banned. `marcus` is meant to be banned later through `PATCH /users/{id}`, so the audit trail records the ban.
- Avatars come from a generated JSON file imported by this module. Accounts with an authenticator get the `root` photo, and other personas get the `customer` photo. Filler customers alternate by index. Consent also alternates by index (even indexes opt in).
- Seeding is idempotent through `insertIfAbsent`, but timestamps such as `verifiedAt` and the consent dates use `new Date()` at module load. The backup-code salt is minted once per process.
