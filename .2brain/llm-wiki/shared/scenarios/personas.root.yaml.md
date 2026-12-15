---
source: shared/scenarios/personas.root.yaml
source_sha256: fe3ed7f29960899b4470a22ee20c6dc802e57e078bc27cb4beb27c70fa720073
context_sha256: 5ac9b91f297428875bced376864f1d569eab69ab71960570b0b274456e16a6da
generated_at: 2026-12-14T10:41:30.136404+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/scenarios/personas.root.yaml

## Purpose
Declares the root set of demo login accounts: who each persona is, which roles it holds, and what state it starts in. `npm run regenerate` merges these accounts, together with any a module adds from its own folder, into `shared/scenarios/personas.generated.yaml`. Passwords are public by design because they only reach demo data and generated API client collections, never a deployed database.

## Key elements
- `staffTotpSecret`: one Base32 (160-bit) secret shared by every authenticator-enabled account.
- `accounts`: map of persona key to `email`, `username`, `defaultPassword`, `memberships`, and `state`.
- `memberships`: a list of `{ scope, role }` entries. Scope is `tenant` or `platform`. A customer holds none.
- `state` flags:
  - `verified`: the address is proven.
  - `active`: `false` means every login is refused.
  - `twoFactor`: email 2FA is armed, with five known single-use backup codes.
  - `authenticator`: an authenticator app is armed with `staffTotpSecret`.
  - `pendingEmail`: an unconfirmed address change, or null.
  - `analyticsConsent`: opted in to analytics.
- Personas:
  - Staff:
    - `admin` (tenant admin plus platform operator)
    - `editor`
    - `moderator`
    - `manager`
    - `support`
    - `operator` (platform only)
  - Customers with no memberships:
    - `user` (analytics consent on)
    - `secondUser`
  - Edge-case customers:
    - `unverified`
    - `twoFactor`
    - `pendingEmail`
    - `banned` (`active: false`)

## Relationships
- `shared/rules/authorization-roles.generated.yaml`: every role named in `memberships` must come from this file. Customers have no role there because customer status is computed from `verified`, not granted.
- `shared/scenarios/personas.generated.yaml`: the output of `npm run regenerate`, which merges the accounts in this file with those contributed by modules. Edit this file or the module sources, not the generated one.

## Notes
- Ids, images, address books and filler customers are not defined here. They stay in `scenarios/` code.
- `NODE_SEED_<NAME>_PASSWORD` overrides an account's password.
- The file says the paired frontend's browser suite reads logins from the scenario description (`GET /__test/scenario`) instead of keeping its own copy.
- A staff role grants nothing without `authenticator: true`. All staff personas set it.
- The `user` persona is the one the cart analytics journey logs in as, so it is the only account with `analyticsConsent: true`.
