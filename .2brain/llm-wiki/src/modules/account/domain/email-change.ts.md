---
source: src/modules/account/domain/email-change.ts
source_sha256: d216a5b3259a75c01cfd6373ccb5ac9344e52a09978e807154402169ce2c5ac5
context_sha256: adb08582bf54e3ade4442a3329ed7611bc782b8a5df3a2efeffc14a4f63bb6c0
generated_at: 2026-12-14T11:29:56.183629+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/domain/email-change.ts

## Purpose
A pure, I/O-free transition table for the email-change flow. The state is never stored. It is derived from two optional User fields (`pendingEmail`, `previousEmail`). This file is the one place that lists every state/event edge.

## Key elements
- `EMAIL_CHANGE_STATES` / `EmailChangeState`: the four states `idle`, `pending`, `changed` and `changedPending`.
  - `idle`: no change pending and no previous address kept.
  - `pending`: a new address is waiting for its proof link.
  - `changed`: the swap has happened and the old address is kept for the undo window.
  - `changedPending`: a second change was requested during the undo window.
- `EMAIL_CHANGE_EVENTS` / `EmailChangeEvent`: the events `request`, `resend`, `confirm`, `cancel`, `undo` and `lapse`.
- `EmailChangeFields`: the input shape, with optional/nullable `pendingEmail` and `previousEmail`.
- `emailChangeStateOf(fields)`: maps the two fields to a state. A truthy `pendingEmail` means pending, and a truthy `previousEmail` means changed.
- `emailChangeNext(state, event)`: looks up the `TRANSITIONS` table (not exported). It returns the next state, or `undefined` if the event does not apply in that state.
- `undoRestoresPreviousEmail(state)`: true only for `changed`. In any other state, an undo link cancels the pending address instead of restoring the old one.

## Relationships
- `src/modules/account/domain/index.ts`: the domain barrel. It presumably re-exports this module, but its content isn't shown.
- `src/modules/account/services/email-change.ts` and `src/modules/account/services/verification.ts`: service-layer neighbors. Their content isn't shown, so the exact calls are unknown. The `request`, `confirm` and `cancel` event docs refer to the `/account/email-change` endpoints.
- `src/modules/account/tests/unit/email-change-domain.test.ts`: unit tests for this module.

## Notes
- `undefined` from `emailChangeNext` means "no-op". The code comment says callers answer with a no-op rather than an error, because each event is safe to repeat.
- `undo` on `pending` goes to `idle`, but on `changedPending` it goes to `changed`. `undoRestoresPreviousEmail` is true only for `changed`.
- `lapse` from `changedPending` goes to `pending`: the old address is forgotten but the pending request survives.
- `confirm` from `changedPending` goes to `changed`.
- Empty strings count as absent, because the fields are checked with `Boolean(...)`.
- See `docs/modules/account.md#proving-an-address`.
