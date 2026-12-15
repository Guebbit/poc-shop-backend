---
source: tests/support/totp.ts
source_sha256: 1ad78e5f1a0aedeb43dc4199fa92662877ad453e156280dc5452e0ce2574ef2d
context_sha256: e480c8d86371bdfe7ad6cd7d3ba235f8b4a5e40d187e09363eb953e3da581399
generated_at: 2026-12-14T16:07:45.133022+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/totp.ts

## Purpose
Test helper that produces the TOTP code a real authenticator app would show for a given secret. It lets tests enroll and verify two-factor authentication without waiting in real time for 30-second windows.

## Key elements
- `codeFor(secret, stepsFromNow): Promise<string>` – the file's only export. It calls `generate` from `otplib` with the secret and an explicit `epoch` of now plus `stepsFromNow * 30` seconds. It returns the code for that RFC 6238 time step.

## Relationships
- Imported by the account contract tests (`oauth.contract.test.ts`, `two-factor.contract.test.ts`). It is also used by the account integration tests: `link-crash-window`, `login-restore`, `revocation-causes`, `session-epoch`, `session-modes`, `session-remint-amr`, `step-up-otp`, `two-factor-concurrency`, `two-factor-trail` and `two-factor`.
- Used by the api-keys test `revoked-by-authenticator-removal.test.ts`.
- Used by the journey tests `an-accounts-whole-security-life.test.ts` and `social-login-with-a-second-factor.test.ts`.
- Depends only on the external `otplib` package.

## Notes
- `stepsFromNow` has no default, so callers must choose a step.
  - Use step 0 ("now") for the code that confirms a fresh enrollment.
  - Use step 1 for every code minted after that confirm. The "now" step is already spent, and replay protection would refuse it.
- The server-side `epochTolerance` is symmetric (past and future). A code minted one step ahead therefore verifies immediately, with no real 30-second wait.
