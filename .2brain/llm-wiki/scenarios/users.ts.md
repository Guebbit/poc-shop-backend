---
source: scenarios/users.ts
generated_at: 2026-12-15T05:54:48.898329+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/users.ts

## Purpose
Defines the user-directory slice of the demo dataset. It builds user rows for every named persona account (root, customer, and the newer tenant-role personas and staff) and for ten further filler customers. It exposes seeding functions that write them idempotently. Ids and credentials for the named accounts come from `@scenarios/accounts`. The persona state comes from `shared/scenarios/personas.generated.yaml`, loaded through `personas-schema`.

## Key elements
- `SEED_CUSTOMER_IDS`: exported map of the ten filler customers (`amelia`, `benjamin`, `chloe`, `daniel`, `grace`, `felix`, `priya`, `marcus`, `harper`, `isla`) to deterministic ids. Ids come from `seedCustomerId(index)`, a fixed-prefix hex string rather than a time-based `ObjectId`, so reseeding is idempotent.
- `SEED_CUSTOMER_EMAILS`: exported map of the same keys to `<username>@example.com`. Consumers use it to sign these customers in.
- `userOf(name)`: builds a `makeUser` row from a persona entry. It uses the persona's state flags to decide which fields to set:
  - `verified` sets `verifiedAt`.
  - `active` unset sets `active: false`.
  - `pendingEmail` sets `pendingEmail`.
  - `analyticsConsent` sets the consent flag and its date.
  - `authenticator` adds an armed TOTP method.
  - `twoFactor` adds email 2FA.
  
  Every account gets the terms-accepted fields. Accounts with an authenticator get the `root` photo and all others get the `customer` photo.
- `armedAuthenticator(userId)`: returns a TOTP method entry. Its id is the account id, and the secret is `SEED_STAFF_TOTP_SECRET` encrypted with `encryptTotpSecret`, bound to that id.
- `emailTwoFactor()`: returns an email 2FA method plus hashed fixed backup codes (`SEED_TWO_FACTOR_BACKUP_CODES`). The salt is generated once per process.
- `namedUsers`: one user per entry in `PERSONA_NAMES`.
- `customerUsers`: the ten filler customers. They are verified and active, consent alternates by index, and the avatar alternates between the `root` and `customer` images. They use `makeUser`'s default password.
- `seedNamedUsersCollection()`: exported. It seeds only the named accounts, via `insertIfAbsent(userRepository, …)`.
- `moduleFixture`: exported as `{ seed: seedUsersCollection }`. `seedUsersCollection` seeds the named accounts and the filler customers.

## Relationships
- `scenarios/accounts.ts`: supplies `SEED_IDS`, `seedCredentials`, `SEED_TWO_FACTOR_BACKUP_CODES` and `SEED_STAFF_TOTP_SECRET`. The filler customers are deliberately not registered there.
- `scenarios/personas-schema.ts`: supplies `personas`, `PERSONA_NAMES` and the `PersonaName` type, which drive `userOf`.
- `scenarios/seed.ts`: supplies `insertIfAbsent` and the `SeedOutcome` type used for idempotent writes.
- `scenarios/blank.ts`: its `seedBlank` calls `seedNamedUsersCollection`.
- `scenarios/flows/shop-history.ts`: reads `SEED_CUSTOMER_IDS` and `SEED_CUSTOMER_EMAILS`, and logs in with `makeUser`'s default password.
- `src/modules/users/factories.ts`: supplies `makeUser` and the `UserOverrides` type.
- `src/modules/users/repository.ts`: supplies `userRepository`, the write target.
- `src/modules/account/consent-record.ts`: supplies `termsVersion()`.
- `src/modules/account/two-factor/backup-codes.ts` and `totp.ts`: supply the backup-code salt and hashing, and TOTP secret encryption.
- `tests/integration/scenarios/shop.test.ts`: a graph neighbor. The file content shows no direct interaction with it.

## Notes
- The `shop` scenario seeds named and filler users. `blank` seeds only the named accounts, because it has no shop for customers.
- No filler customer is seeded banned. A comment says `marcus` is banned later through `PATCH /users/{id}` so the audit trail records it.
- The `moduleFixture` entry is picked up by `npm run regenerate` into the module fixture table (`scenarios/module-fixtures.ts`). Deleting this file removes the entry.
- Avatar images come from a generated JSON file imported as `./users-images.generated.json`.
- Timestamps such as `verifiedAt` and the 2FA enrolment dates use `new Date()`, so they differ per run. `insertIfAbsent` means an existing row is not changed.
