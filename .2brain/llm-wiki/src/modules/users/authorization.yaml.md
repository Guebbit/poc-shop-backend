---
source: src/modules/users/authorization.yaml
source_sha256: 8c9410774ee88114ad06c0243cc54090aecb0a0e52d37e6a605748121ebe7274
context_sha256: 0a9c1d2552db36093dbe557de06774934d892aa164ab953bdf10dfb52204934e
generated_at: 2026-12-19T12:22:11.987305+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/authorization.yaml

## Purpose
Declares the authorization rules (permission keys) and rule sets for the `users` module. Each rule describes one action on the `User` subject that applies to *other people's* accounts. Sets bundle rules into named, assignable units.

## Key elements
- **`rules`** — five entries, all `subject: User`, `module: users`, `scope: tenant`:
  - `read:User` — read other people's accounts. Reading your own is `account`, not a key here.
  - `create:User` — create an account for someone else.
  - `update:User` — change someone else's profile (username, image, locale, phone, website). It never covers credentials, `active`, or the role (that is `assign:Role`).
  - `ban:User` — deactivate or reactivate someone else's account.
  - `delete:User` — erase someone else's account. It is the only rule with `stepUp: critical`.
- **`sets`** — five sets in module `users`. Each wraps exactly one rule:
  - `UserDisplay` → `read:User`
  - `UserCreation` → `create:User`
  - `UserEditing` → `update:User`
  - `UserBanning` → `ban:User`
  - `UserErasure` → `delete:User`

## Relationships
- Its neighbor `authorization-roles.yaml` is in the same module. Only this file's contents are visible here, so the exact link is not shown. The set names (`UserDisplay`, `UserCreation`, and so on) are the natural units for a roles file to reference.

## Notes
- `stepUp: critical` on `delete:User` is deliberate, as the inline comment explains. Erasure is irreversible and affects someone else, so a stolen session shouldn't be able to reach it on the strength of a login from earlier that day. The wording implies a recent or fresh re-authentication requirement.
- Rule keys use the `action:Subject` format (for example `read:User`). Sets list rules in that format.
- The rules are split finely on purpose. Profile edits, bans, and role assignment are separate permissions, and `update:User` excludes the role, credentials, and `active`.
- All rules are `scope: tenant`.
