---
source: src/modules/users/alerts.yaml
source_sha256: a50df3bdc62127fc284281bd4a0efb23cf40088f295426d7635943731122742f
context_sha256: d40388cc9f63e6efdd0ec9df71b7c36423b7f2b9b68785da810c452e26213bfa
generated_at: 2026-12-14T14:32:14.020928+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/alerts.yaml

## Purpose
Defines the Prometheus alert rules for the users module. The file holds a single rule group, which `npm run regenerate` joins into the root alert-rules file. It contains rules only. The shared header and any other groups belong to the root file.

## Key elements
- **Group `users.rules`**: the only group in the file.
- **Alert `UserPhoneUnreadable`**:
  - Expression: `increase(users_phone_unreadable_total[15m]) > 0`.
  - `for: 0m`, so it fires as soon as the expression is true.
  - Severity label: `warning`.
  - Summary: "A stored phone number could not be read".
  - The description gives two likely causes: an encryption key was dropped from the ring, or a value was copied to another account. It also says that the account pages leave the phone out, that a data export of the affected account fails, and that `docs/operate/key-rotation.md` has the follow-up steps.

## Relationships
- `src/modules/users/alerts.test.yaml` is the companion test file for these rules.

## Notes
- The account pages skip an unreadable phone and carry on. This alert is the only signal that a key was dropped or a value copied.
- The file's comment says any increase should prompt running `reencrypt --dry-run` and inspecting the key ring.
- Edit this file rather than the generated root alert-rules file, which `npm run regenerate` rebuilds.
