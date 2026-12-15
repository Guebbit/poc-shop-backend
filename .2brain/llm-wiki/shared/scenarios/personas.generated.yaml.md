---
source: shared/scenarios/personas.generated.yaml
source_sha256: b4390666aaae7d6c1a93a2dc091b8553196f0b4d835f444d3b2c0770a4893235
context_sha256: 1594f0ec26796d781491cb4be3e52828a91e519901799e91e4b2548b4c2b3bee
generated_at: 2026-12-14T10:41:18.032432+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/scenarios/personas.generated.yaml

## Purpose
Generated YAML listing the demo login accounts: who each is, which roles it holds, and what state it starts in. It is produced by `npm run regenerate` from `shared/scenarios/personas.root.yaml` plus every module's own persona file, and must not be edited by hand. The header says ids, images, address books and filler customers stay in `scenarios/` code, and that the paired frontend's browser suite reads logins from the scenario description (`GET /__test/scenario`) rather than keeping a copy.

## Key elements
- `staffTotpSecret`: one Base32 (160-bit) secret shared by every authenticator-armed account.
- `accounts`: map keyed by persona name. Each entry has `email`, `username`, `defaultPassword`, `memberships` and `state`.
- `memberships`: list of `{ scope, role }`. Scopes seen are `tenant` and `platform`. An empty list means a customer, whose role is computed from `verified` and never granted.
- `state` flags:
  - `verified`
  - `active` (false means every login is refused)
  - `twoFactor` (email 2FA with five known single-use backup codes)
  - `authenticator` (app armed with `staffTotpSecret`)
  - `pendingEmail` (an unconfirmed address change, or null)
  - `analyticsConsent`
- Personas:
  - `admin`: root@root.it, holds tenant `admin` and platform `operator`.
  - `user`: customer@example.com, no memberships, with analytics consent (the cart analytics journey logs in as this account).
  - `editor`, `moderator`, `manager`, `warehouse`, `support`: one tenant role each, with authenticator armed.
  - `operator`: platform `operator` only, with no tenant membership.
  - `unverified`: `verified: false`.
  - `twoFactor`: email 2FA armed.
  - `pendingEmail`: has `pending-new-address@example.com` pending.
  - `banned`: `active: false`.
  - `secondUser`: a plain second customer.

## Relationships
- `shared/scenarios/personas.root.yaml` is a source this file is generated from (alongside the per-module persona files). Edit it, or a module's persona file, instead of this one.
- `shared/rules/authorization-roles.generated.yaml` defines the roles. Every `role` named in a membership here (`admin`, `operator`, `editor`, `moderator`, `manager`, `warehouse`, `support`) must exist there.

## Notes
- Passwords are public on purpose. They only reach demo data and generated API client collections, never a deployed database. `NODE_SEED_<NAME>_PASSWORD` overrides one per account.
- Staff roles grant nothing without an armed authenticator, which is why every staff persona has `authenticator: true`.
- The `state` flow-style maps are formatted multi-line, which is the generator's output format.
