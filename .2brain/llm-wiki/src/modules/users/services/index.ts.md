---
source: src/modules/users/services/index.ts
generated_at: 2026-12-14T14:39:51.725864+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/index.ts

## Purpose
Barrel and public surface of the users module's service layer. It assembles the User document's admin CRUD, search and a few sibling-facing reads into a single `userService` object. Controllers and sibling modules call through it rather than the per-flow files. Flows such as authenticate, register, verify, 2FA and erase belong to `account` and sit behind a separate `account` friend file (`../friends/account.ts`, relative to this file) that is not part of this barrel.

## Key elements
- `userService`: the exported object. It exposes:
  - Reads: `search`, `getById`, `staffContacts`, `findAuthenticatableById`.
  - Writes: `create`, `updateById`, `activate`, `deactivate`, `removeById`, `restoreById`.
  - Roles: `assignUserRole`, `revokeUserRole`.
  - API-key credential use: `touchApiKeyUse`.
  - Presenters: `toAccount` (an alias of `presentAccount` from `../presenter`), `toUserContract`, `toUserListItems`.
- Re-exports:
  - `isAuthenticatable` and `isRestorable` from `../authenticatable`.
  - `personalDataSubjectOf` from `./personal-data-subject`.
  - `privacyFrontendLink` from `../config`.
- Type re-exports: `TwoFactorSecretRing` (from `./reencrypt`) and `StaffContact` (from `./read`).

## Relationships
- It imports from the sibling files `./read`, `./activation`, `./create`, `./update`, `./role`, `./remove`, `./lookups` and `./credentials`. It also imports `../presenter`.
- Neighbor modules reach users through this barrel. That includes api-keys services (`api-keys.ts`, `resolver.ts`), cart `checkout.ts`, notifications `staff.ts` (plausibly via `staffContacts`), and the orders services (`crud.ts`, `notify.ts`, `purchase-hold-records.ts`). The account, api-keys, cart, delivery and orders integration tests are also listed as neighbors.
- `account` does not use this surface for its own flows. It uses `accountUserService`, which is defined outside this file.

## Notes
- Staff-role checks:
  - `updateById`, `activate`, `deactivate` and `removeById` load by id and ask the staff-role question first.
  - `assignUserRole` and `revokeUserRole` are the role door and check the grant itself.
- Siblings cannot reach steps that trust their caller. Those steps are deliberately kept out of this object.
- The barrel never publishes a presenter function directly. Siblings shape accounts through `userService.toAccount`.
- `privacyFrontendLink` is re-exported for `account`'s setup mail. That mail is a person's first contact, which falls under GDPR Art. 14(3)(b).
- Design docs: `docs/modules/users.md#its-neighbourhood`.
