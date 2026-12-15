---
source: src/modules/account/domain/revocation.ts
source_sha256: 7e3882725fde6b1446ca8b8f5ba2806b788f3cd16b848a5b9ef286033df39e61
context_sha256: 67a9b562c7f7e3b8a7b4ab7152d49d33b9db738de5883abecd0f230172132008
generated_at: 2026-12-15T06:08:37.029363+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/domain/revocation.ts

## Purpose
A pure, I/O-free table describing every way an account's sessions end. For each cause it records what the revocation does (how the session epoch moves, whether pending links are purged, whether subscribers are told, whether the caller keeps a session, and which session modes apply). `src/modules/account/services/revocation.ts` reads the table to act on it. The type of reasons an `account.sessions_revoked` event can carry is derived from it, so the list is not restated elsewhere.

## Key elements
- `RevocationRow` (interface): the shape of one cause's behavior. Every cause ends every session of the account.
  - `epoch`: `'with-write'` means the credential's own write moves the session epoch. `'own'` means `revokeFor` moves it in its own transaction.
  - `pending`: also purge one-time links and challenges issued under the old credential.
  - `announce`: notify `account.sessions_revoked` subscribers (`api-keys` revokes what was minted).
  - `callerKeeps`: the acting caller is re-minted in the same response.
  - `modes`: `'both'` or `'jwt'`.
- `REVOCATION` (const): the table, declared `as const satisfies Record<string, RevocationRow>` so literal types are kept. Causes: `password-change`, `password-reset`, `logout-all`, `email-change-confirm`, `email-change-undo`, `two-factor-change`, `deactivation`, `deletion-scheduled`, `refresh-reuse`.
- `RevocationCause`: `keyof typeof REVOCATION`.
- `SessionsRevokedReason`: the subset of causes whose `announce` is `true`. From the table these are `password-reset`, `logout-all` and `email-change-undo`.
- `REASONS_MATCH_CONTRACT`: a compile-time check, typed `SameMembers<SessionsRevokedReason, ContractedReason>` and set to `true`. It fails `tsc` if the derived reasons and the contract's `reason` enum (`asyncapi.domain-events.yaml`) differ in either direction.
- `announces(cause)`: a type guard that returns `REVOCATION[cause].announce` and narrows the cause to `SessionsRevokedReason`.

## Relationships
- `src/types/index.ts` and `src/types/same-members.ts`: supply `SameMembers` and the contract's `SessionsRevokedReason` (imported as `ContractedReason`) through the `@types` alias. They are used only for the compile-time contract check.
- `src/modules/account/services/revocation.ts`: the consumer that reads the table to perform revocations (per the module docs).
- `src/modules/account/events.ts`, `src/modules/api-keys/emails.ts` and `src/modules/account/services/password.ts`: not imported by this file. The `api-keys` module is mentioned as the subscriber that revokes minted keys when an announcing cause fires.
- `src/modules/account/domain/index.ts`: presumably re-exports this module. This is not visible in the file.
- `src/modules/account/tests/unit/revocation-table.test.ts` and `src/modules/account/tests/integration/revocation-causes.test.ts`: neighbor tests for the table and the causes.

## Notes
- `deactivation`: a ban moves the epoch in `users`' own save, so this cause only purges the links the ban left behind.
- `deletion-scheduled`: `users` moves the epoch in `scheduleOwnDeletion`'s save. It is deliberately not announced, because the owner asked for the deletion and the suspended keys return with the account.
- `refresh-reuse` is the only cause limited to `jwt` mode, since refresh-token reuse exists only there.
- Changing a cause's `announce` flag changes `SessionsRevokedReason`. The contract enum must be updated to match, or compilation fails.
