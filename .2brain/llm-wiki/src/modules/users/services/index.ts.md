---
source: src/modules/users/services/index.ts
generated_at: 2026-12-15T06:32:52.974953+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/index.ts

## Purpose
Barrel and public entry point for the users module's service layer. It collects the per-flow functions (read, create, update, role, activation, remove, lookups, credentials) into a single `userService` object. This object covers the User document's admin CRUD and search, plus the few reads sibling modules actually use. Flows that authenticate, register, verify, 2FA-protect or erase belong to `account` and sit behind `src/modules/users/friends/account.ts`.

## Key elements
- `userService`: the public surface that controllers call instead of the bare functions. It exposes:
  - `search`, `getById`, `staffContacts`
  - `create`
  - `updateById`
  - `assignUserRole`, `revokeUserRole`
  - `activate`, `deactivate`
  - `removeById`, `restoreById`
  - `findAuthenticatableById`
  - `touchApiKeyUse`
  - `toAccount`, which is `presentAccount` from `../presenter`
  - `toUserContract`, `toUserListItems`
- Re-exports:
  - `isAuthenticatable` and `isRestorable` from `../authenticatable`
  - `personalDataSubjectOf` from `./personal-data-subject`
  - `privacyFrontendLink` from `../config`
- Type re-exports: `TwoFactorSecretRing` (from `./reencrypt`) and `StaffContact` (from `./read`).

## Relationships
- Wires together the sibling files `./read`, `./activation`, `./create`, `./update`, `./role`, `./remove`, `./lookups` and `./credentials`, plus `../presenter`. It contains no logic of its own.
- Other modules reach users through this file. The graph neighbors include:
  - `src/modules/api-keys/services/api-keys.ts` and `src/modules/api-keys/services/resolver.ts`
  - `src/modules/cart/services/checkout.ts`
  - `src/modules/notifications/services/staff.ts`
  - `src/modules/orders/services/crud.ts`, `src/modules/orders/services/notify.ts` and `src/modules/orders/services/purchase-hold-records.ts`
  - Integration tests in `account`, `api-keys`, `cart`, `delivery` and `orders`
- The file does not show which export each neighbor uses.
- `account` does not use this surface for its own steps. It goes through `accountUserService` in `src/modules/users/friends/account.ts`, which is not a graph neighbor of this file.

## Notes
- Controllers call through `userService`, never the bare functions.
- `updateById`, `activate`, `deactivate` and `removeById` load by id and ask the staff-role question first. `assignUserRole` and `revokeUserRole` are the role door and check the grant itself.
- Steps that trust their caller are deliberately kept out of this object, so a sibling module cannot reach them.
- The barrel does not publish a presenter function directly. Siblings that need to shape an account for a response use `userService.toAccount`.
- `privacyFrontendLink` is exported because `account`'s setup mail is a person's first contact (GDPR Art. 14(3)(b)).
- HTTP, sessions, emails, rate limits and anti-automation stay in `account`. These files enforce only what the document itself requires.
- See `docs/modules/users.md#its-neighbourhood`.
