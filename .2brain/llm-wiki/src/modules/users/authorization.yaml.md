---
source: src/modules/users/authorization.yaml
source_sha256: 8c9410774ee88114ad06c0243cc54090aecb0a0e52d37e6a605748121ebe7274
context_sha256: eebc1724c00fcf35732c67043260afd29fb8a2cd0096a092149e49cdddfab418
generated_at: 2026-12-14T14:33:23.713497+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `users` module. Each rule is an `action:subject` permission that governs what a caller may do to *other people's* user accounts. Sets bundle rules into named, assignable units.

## Key elements
- **`rules`**: five permissions on subject `User`, all with `module: users` and `scope: tenant`:
  - `read`: read other people's accounts. Reading your own account is `account`, not a key.
  - `create`: create an account for someone else.
  - `update`: change someone else's profile (username, image, locale, phone, website). It never covers credentials, `active`, or the role (that is `assign:Role`).
  - `ban`: deactivate someone else's account, or lift the deactivation.
  - `delete`: erase someone else's account. It is the only rule with `stepUp: critical`, because the action is irreversible and affects somebody else.
- **`sets`**: five named sets, each containing exactly one rule, all with `module: users`:
  - `UserDisplay` → `read:User`
  - `UserCreation` → `create:User`
  - `UserEditing` → `update:User`
  - `UserBanning` → `ban:User`
  - `UserErasure` → `delete:User`

## Relationships
- `authorization-roles.yaml` is a sibling file in the same module. Its contents are not shown here, so this page does not describe the link. The sets defined here are presumably what roles reference.
- `openapi.yaml` is the module's API spec. This file doesn't reference it directly.

## Notes
- The `stepUp: critical` marker on `delete` means a recent, stronger authentication is required, so a stale or stolen session can't erase accounts.
- The rule descriptions point to other permissions for what `update` excludes: role changes go through `assign:Role`, and reading or managing one's own account is handled by `account`.
- Rule and set descriptions are mostly parallel, and the set names are the mechanism for granting permissions in bundles.
