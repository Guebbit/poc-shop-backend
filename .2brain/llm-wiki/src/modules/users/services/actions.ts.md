---
source: src/modules/users/services/actions.ts
source_sha256: 1877d454a6eed2078f7c7f0cf812ee4d062012330ce22d293fb77641fb8f3f1c
context_sha256: 1ed963b3f172b2a44d86e3dc257a49835ca47fb19277ae9a7c24bb1f5f21addb
generated_at: 2026-12-14T14:38:19.478328+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/actions.ts

## Purpose
Computes the `User.actions` block: a set of boolean flags describing what one caller may do to one account. Each flag combines the caller's held permission keys, the protection of staff accounts (`mayChangeAccount` from the `access` module) and the account's own state. This lets clients avoid offering moves the server would refuse. The presenter only maps the finished block.

## Key elements
- `ActionsSubject`: a `Pick` of `UserWire` (`id`, `active`, `deletedAt`, `purgeAt`), which is the only part of an account the function reads.
- `userActionsFor(user, ownerHoldsRole, ownerHoldsTenantRole, caller, now = new Date())`: pure function (no lookup, no I/O) that returns a `UserActions` object with these flags:
  - `update`: reachable and the caller holds `update:User`.
  - `assignRole`: the caller holds `assign:Role` and the account is not deleted.
  - `revokeRole`: same as `assignRole`, and the owner also holds a role in the tenant.
  - `delete`: reachable, the caller holds `delete:User`, and the account is not deleted.
  - `hardDelete`: reachable and the caller holds `delete:User`.
  - `restore`: reachable, the caller holds `delete:User`, the account is deleted, and its `purgeAt` has not passed `now`.
  - `activate` / `deactivate`: reachable and the caller holds `ban:User`, with the account currently inactive / active.

## Relationships
- `@kernel/ability` (`src/kernel/ability.ts`): `heldRules(caller)` supplies the set of rule keys the caller holds.
- `@modules/access` (`src/modules/access/index.ts`): `mayChangeAccount` applies the staff-account protection. The implementation sits in `src/modules/access/domain/protection.ts`.
- `../model` (`src/modules/users/model.ts`): supplies the `UserWire` type that `ActionsSubject` narrows.
- `@types` (`src/types/index.ts`, `src/types/auth-context.ts`): supplies the `Caller` and `UserActions` types.
- `src/modules/users/tests/unit/actions.test.ts`: unit tests for this function.
- `src/modules/users/services/read.ts` is a graph neighbor, but this file's content shows no direct interaction with it. The doc comment says the caller makes the two role lookups, once per request or per page.

## Notes
- The role lookups (`ownerHoldsRole`, `ownerHoldsTenantRole`) are inputs, not fetched here. `ownerHoldsRole` covers a staff role in the tenant or over the installation. `ownerHoldsTenantRole` covers only the tenant, the one role `revoke-role` accepts.
- Role flags depend on the `assign:Role` grant, not on `mayChangeAccount`. Anyone holding `assign:Role` already passes that protection, and nobody else reaches the role door.
- Both `activate` and `deactivate` depend on `ban:User`, because an inactive account counts as a ban. Per the comments, support has no `ban:User`.
- An undefined `active` is treated as `true`.
- A row scheduled for erasure by its owner and past `purgeAt` cannot be restored, because it waits only for the purge job.
- `now` defaults to the current time and can be injected for tests.
- Further documentation is referenced at `docs/modules/users.md#actions`.
