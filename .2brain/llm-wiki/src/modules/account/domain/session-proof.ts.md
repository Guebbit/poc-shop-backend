---
source: src/modules/account/domain/session-proof.ts
generated_at: 2026-12-19T11:13:05.307962+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/domain/session-proof.ts

## Purpose
Pure, I/O-free rules about what a session's `amr` (authentication methods references, RFC 8176) claims: which values this app mints, how proofs accumulate, and when a first session must be refused for lacking a second factor. It is shared by every mint path so they apply identical rules. The file's header points to `docs/modules/account-sessions.md#the-mint-guard`.

## Key elements
- `AMR` – constant map of the proof values a session can claim:
  - `password` → `'pwd'`: the account's password was checked.
  - `otp` → `'otp'`: a second-factor code was verified.
  - `email` → `'email'`: a mailed step-up code was verified. This is an app-specific value, not a registered one. It is kept separate from `otp` because a mailed code is not a second factor here.
- `withProofs(carried, ...added)` – returns the carried proofs plus the added ones, with duplicates removed and in first-seen order. It returns a new array.
- `firstSessionRefused(armed, amr)` – returns a truthy-boolean result (`true`) only when the account has a second factor armed (`armed`) and `amr` does not include `AMR.otp`. It applies to a first session only. A re-mint continues a session that already passed, so it is never asked this.

## Relationships
The neighbor list gives the dependency graph's edges. The file itself shows only that it has no imports and exports pure helpers, so the specific usages below are not visible in it.
- The account controllers (`src/modules/account/controllers/post-login.ts`, `post-login-2fa.ts`, `post-signup.ts`, `post-password-change.ts`, `post-2fa-confirm.ts`, `post-2fa-disable.ts`, `post-2fa-method-remove.ts`), `src/modules/account/services/reauth.ts` and `src/modules/account/session/mint-guard.ts` are related to this file in the graph. They are the mint paths the header says share these rules. The header's doc link points to "the mint guard", so `src/modules/account/session/mint-guard.ts` is the likely place for the refusal check.
- `src/modules/account/domain/index.ts` is a neighbor in the graph, probably as a re-export point.
- `src/modules/account/tests/unit/session-proof.test.ts` covers these rules, and `src/modules/account/tests/factories.ts` is also related.

## Notes
- `AMR.password` is the string `'pwd'`, not `'password'`.
- `amr` and `carried` are typed as `readonly string[]`, so they are not restricted to the `AMR` values.
- `firstSessionRefused` checks only for `otp`. An `email` proof does not satisfy it.
