---
source: src/modules/account/domain/revocation.ts
generated_at: 2026-12-14T11:30:12.088678+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/domain/revocation.ts

## Purpose
Defines, as a pure table with no I/O, every cause that ends an account's sessions. The table records what each cause does and whether it notifies subscribers. `src/modules/account/services/revocation.ts` reads the table to act. The type of the reasons an `account.sessions_revoked` event can carry is derived from it, so the list is never restated.

## Key elements
- **`RevocationRow`**: the shape of one row. Every cause ends every session of the account. The fields are:
  - `epoch`: `'with-write'` means the credential's own write moves the session epoch. `'own'` means `revokeFor` moves it in its own transaction.
  - `pending`: also purge the one-time links and challenges issued under the old credential.
  - `announce`: tell `account.sessions_revoked` subscribers.
  - `callerKeeps`: the acting caller is re-minted in the same response.
  - `modes`: `'both'` or `'jwt'`.
- **`REVOCATION`**: the table, declared `as const satisfies Record<string, RevocationRow>` so the literal types survive. Its causes are `password-change`, `password-reset`, `logout-all`, `email-change-confirm`, `email-change-undo`, `two-factor-change`, `deactivation`, `deletion-scheduled` and `refresh-reuse`.
- **`RevocationCause`**: `keyof typeof REVOCATION`.
- **`SessionsRevokedReason`**: a mapped type holding the causes whose `announce` is literally `true`. These are `password-reset`, `logout-all` and `email-change-undo`.
- **`REASONS_MATCH_CONTRACT`**: a compile-time check, typed `SameMembers<SessionsRevokedReason, ContractedReason>` and set to `true`. It ties the derived reasons to the contract's `reason` enum in `asyncapi.domain-events.yaml`, and `tsc` fails if they drift in either direction.
- **`announces(cause)`**: a type guard that returns `REVOCATION[cause].announce` and narrows the cause to `SessionsRevokedReason`.

## Relationships
- Imports `SameMembers` and `SessionsRevokedReason` (aliased `ContractedReason`) from `@types`, which maps to `src/types/index.ts` and `src/types/same-members.ts`.
- `src/modules/account/services/revocation.ts` reads the table to decide what each cause does.
- The doc comment says the `api-keys` module revokes what was minted when it receives `account.sessions_revoked`. `src/modules/api-keys/emails.ts` is a graph neighbor, but this file doesn't show how it uses the table.
- The tests `src/modules/account/tests/unit/revocation-table.test.ts` and `src/modules/account/tests/integration/revocation-causes.test.ts` are neighbors, so they likely cover the table and its causes.
- `src/modules/account/domain/index.ts`, `src/modules/account/events.ts` and `src/modules/account/services/password.ts` are neighbors. This file doesn't show how they use it.

## Notes
- `deactivation` and `deletion-scheduled` use `epoch: 'with-write'`, but `users` moves the epoch in its own save (a ban, or `scheduleOwnDeletion`). The `deactivation` cause only purges the links the ban leaves behind.
- `deletion-scheduled` deliberately does not announce. The owner asked for the deletion, and the suspended keys come back with the account.
- `refresh-reuse` is the only cause limited to `jwt` mode, because refresh-token reuse exists only there.
- `callerKeeps` is `true` only for `password-change` and `two-factor-change`.
- To add a cause or change `announce`, edit `REVOCATION`. If the announced set changes, the contract enum must change with it or the build fails.
