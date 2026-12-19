---
source: shared/scenarios/personas.root.yaml
generated_at: 2026-12-19T10:51:43.287019+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/scenarios/personas.root.yaml

## Purpose
Declares the root set of demo login accounts: who each persona is, which roles it holds, and what state it starts in. Modules can add their own personas from a `personas.yaml` in their folder. `npm run regenerate` merges everything into `shared/scenarios/personas.generated.yaml`. The paired frontend's browser suite reads logins from the scenario description (`GET /__test/scenario`) instead of keeping its own copy.

## Key elements
- `staffTotpSecret`: one shared Base32 (160-bit) secret used by every account with `authenticator: true`.
- `accounts`: map of persona key to `email`, `username`, `defaultPassword`, `memberships`, and `state`.
  - `admin`: root@root.it. Holds both `tenant/admin` and `platform/operator`.
  - `user`: customer@example.com. No memberships, and `analyticsConsent: true` for the cart analytics journey.
  - `editor`, `moderator`, `manager`, `support`: each has one tenant role of the same name and an authenticator armed.
  - `operator`: platform-scoped `operator` role only, with no tenant membership.
  - `unverified`: `verified: false`.
  - `twoFactor`: email 2FA armed (`twoFactor: true`).
  - `pendingEmail`: has an unconfirmed move to `pending-new-address@example.com`.
  - `banned`: `active: false`, so every login is refused.
  - `secondUser`: a plain second customer.
- `state` flags: `verified`, `active`, `twoFactor`, `authenticator`, `pendingEmail`, `analyticsConsent`.
- `memberships`: list of `{ scope, role }`. The scopes used are `tenant` and `platform`.

## Relationships
- `shared/scenarios/personas.generated.yaml`: the merged output of this file plus any module-contributed personas. It is produced by `npm run regenerate`, so edit this root file rather than the generated one.

## Notes
- Passwords are public on purpose. They only reach demo data and generated API client collections, never a deployed database. `NODE_SEED_<NAME>_PASSWORD` overrides one per account.
- Ids, images, address books and filler customers are not here. They stay in `scenarios/` code.
- Membership roles must name a role from `shared/rules/authorization-roles.generated.yaml`.
- A customer holds no role membership. The customer role is computed from `verified` and is never granted.
- A staff role grants nothing without an armed authenticator (`staffTotpSecret`).
- `twoFactor: true` also means five known single-use backup codes.
- `docs/build/demo-profile.md` links to this file.
