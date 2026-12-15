---
source: scenarios/accounts.ts
source_sha256: 0c8e15154fc140571e244be3e08697dde3bc76c772b0d98a295dac221414a5e7
context_sha256: 135f7541ee573934535e17c68c50eac3ae7cdc1cac391f6439d6d9528d7e3369
generated_at: 2026-12-14T10:03:01.087041+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/accounts.ts

## Purpose
Defines who the seed (demo/e2e) accounts are: their fixed ids, their login credentials, and the data published about them. Logins, states and roles come from `shared/scenarios/personas.generated.yaml` (via `personas-schema`), while the ids live here because other scenario files seed rows owned by these people and import the id from this file. Passwords stay plaintext because the schema's pre-save hook hashes them. The paired frontend's e2e reads logins from the scenario description (`seedCredentials`), so it keeps no copy.

## Key elements
- **`SEED_*_ID` constants** — fixed 24-char hex ObjectId strings for each account:
  - Admin (`SEED_ADMIN_ID`), user, editor and moderator.
  - Five customer personas: unverified, two-factor, pending-email, banned, second-user.
  - Staff: manager, support and operator (platform-only).
- **`SEED_IDS`** — `Record<PersonaName, string>` mapping every persona name to its id, spreading in `modulePersonaIds` (from the generated `./persona-ids.generated`) for module-owned accounts.
- **`SEED_STAFF_TOTP_SECRET`** — plaintext base32 authenticator secret, read from `seedPasswordsConfig().NODE_SEED_STAFF_TOTP_SECRET`.
- **`SEED_PENDING_EMAIL_TARGET`** — the unconfirmed new email, taken from `personas.accounts.pendingEmail.state.pendingEmail`.
- **`SEED_TWO_FACTOR_BACKUP_CODES`** — five fixed, single-use plaintext backup codes (10 hex chars each). The row stores only digests, and the reset restores them.
- **`SeedLogin`** — interface with `email`, `password`, optional `totpSecret` and optional `backupCodes`.
- **`seedCredentials`** — `Record<PersonaName, SeedLogin>` built once at module load. For each name in `PERSONA_NAMES`, the internal `loginOf` takes the email and state from the personas YAML and the password from `seedPasswords()`. It adds `totpSecret` if `state.authenticator` is set and `backupCodes` if `state.twoFactor` is set.
- **`SEED_ADMIN_PASSWORD` / `SEED_USER_PASSWORD`** — plaintext passwords of the admin and user, taken from `seedCredentials`.
- **`describeSeed(scenario, subjects)`** — builds the JSON body `{ scenario, accounts: seedCredentials, subjects }` that `GET /__test/scenario` and `--describe-to` publish.

## Relationships
- Imports `seedPasswords` and `seedPasswordsConfig` from `./config` for passwords (env override or committed default) and the TOTP secret.
- Imports `personas` and `PERSONA_NAMES` (and the `PersonaName` type) from `./personas-schema`, which are the source of emails and states.
- A doc comment says `scenarios/users.ts` builds the persona rows. Other scenario files seed rows belonging to these accounts and import ids from here. Neighbors such as `addresses.ts`, `notes.ts`, `wishlist.ts` and `subjects.ts` are likely among these consumers, but the file itself does not show it.
- `describeSeed` takes a `subjects` map (guarantee name to id), so its caller supplies those. The apply flow and tests (`apply.test.ts`, `demo-restore.test.ts`, `access.test.ts`, `shop.test.ts`) sit in the dependency graph, but the file does not show how they use it.

## Notes
- Passwords, the TOTP secret and the backup codes are plaintext on purpose, as demo data published to visitors and e2e journeys. Do not treat them as real secrets.
- Adding a persona means updating the YAML and `SEED_IDS`, which is typed over every `PersonaName`. The `as Record<PersonaName, SeedLogin>` cast in `seedCredentials` relies on `PERSONA_NAMES` listing every key once.
- `seedCredentials` is evaluated at import time, so config and password lookups run when the module is first loaded.
- Module-specific accounts, such as the shop's warehouse, are declared in `scenarios/<module>.ts` and reach this file only through `modulePersonaIds`.
