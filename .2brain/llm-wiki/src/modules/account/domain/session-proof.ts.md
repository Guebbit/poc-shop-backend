---
source: src/modules/account/domain/session-proof.ts
source_sha256: 08cd3592ce444e7f50afd3c78f3b9c6568e632a0185c566f8ddf70baa48b1dcd
context_sha256: 8bf9ac1f7b195219553a47bfce642ef9d589b6f965bdcdde6fd4e75b86ffd334
generated_at: 2026-12-14T11:30:22.990804+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/domain/session-proof.ts

## Purpose
Pure, I/O-free rules about what a session's `amr` (authentication methods references, RFC 8176) claims: which values this app mints, how proofs are combined, and when a first session must be refused for lack of a second factor. Keeping it free of I/O lets every session-mint path share the same rules.

## Key elements
- `AMR` — constant map of the claimable values: `password` → `'pwd'`, `otp` → `'otp'`, `email` → `'email'`.
  - `otp` means a verified second-factor code.
  - `email` is this app's own, non-registered value for a verified mailed step-up code. It is deliberately not `otp`, because a mailed code is not a second factor here.
- `withProofs(carried, ...added)` — returns the carried proofs plus the added ones, de-duplicated, in order of first appearance.
- `firstSessionRefused(armed, amr)` — returns a boolean that is set when the account has a second factor armed (`armed`) and `amr` does not include `AMR.otp`.

## Relationships
- Imported by the account controllers that mint or change sessions: `src/modules/account/controllers/post-login.ts`, `post-login-2fa.ts`, `post-signup.ts`, `post-password-change.ts`, `post-2fa-confirm.ts`, `post-2fa-disable.ts` and `post-2fa-method-remove.ts` (all in the same `controllers` directory). Those are the "mint paths" the module comment refers to.
- `src/modules/account/services/reauth.ts` and `src/modules/account/session/mint-guard.ts` are also graph neighbors. The module doc links to a "mint guard" section of its documentation, which suggests the guard applies `firstSessionRefused`.
- Re-exported through `src/modules/account/domain/index.ts`.
- Covered by `src/modules/account/tests/unit/session-proof.test.ts`. `src/modules/account/tests/factories.ts` is also a neighbor.

## Notes
- `firstSessionRefused` applies only to a FIRST session. A re-mint continues a session that already passed, so it is never asked this question.
- Only `AMR.otp` satisfies the check. `AMR.email` and `AMR.password` do not, so a mailed code can never stand in for a second factor.
- `withProofs` accepts plain `string` values, not just `AMR` values, and it never mutates `carried`.
