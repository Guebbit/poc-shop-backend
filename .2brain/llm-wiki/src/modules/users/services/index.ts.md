---
source: src/modules/users/services/index.ts
generated_at: 2026-12-19T12:23:15.658521+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/index.ts

## Purpose
Barrel for the users module's service layer. It assembles the `userService` object, the public surface that controllers and sibling modules call for the User document's admin CRUD, search, and the few reads siblings need. Each flow lives in its own file. Flows that belong to `account` (authenticate, register, verify, 2FA, erase) are not exposed here. They sit behind `src/modules/users/friends/account.ts`.

## Key elements
- `userService`: the exported object that groups these operations:
  - Reads: `search`, `getById`, `staffContacts`, `findAuthenticatableById`.
  - Writes: `create`, `updateById`, `activate`, `deactivate`, `removeById`, `restoreById`.
  - Role changes: `assignUserRole`, `revokeUserRole`.
  - Credentials: `touchApiKeyUse`.
  - Presentation helpers: `toAccount` (an alias for `presentAccount` from `../presenter`), `toUserContract`, `toUserListItems`.
- Re-exports:
  - `isAuthenticatable` and `isRestorable` from `../authenticatable`.
  - `personalDataSubjectOf`.
  - `privacyFrontendLink` from `../config`. A comment says `account`'s setup mail uses it as the privacy-notice link (GDPR Art. 14(3)(b)).
- Type re-exports: `TwoFactorSecretRing` (from `./reencrypt`) and `StaffContact` (from `./read`).

## Relationships
- Imports the implementations from `./read`, `./activation`, `./create`, `./update`, `./role`, `./remove`, `./lookups` and `./credentials`. It imports `presentAccount` from `../presenter`.
- The neighbor files that consume this barrel are:
  - API keys (`src/modules/api-keys/services/api-keys.ts`, `src/modules/api-keys/services/resolver.ts`).
  - Cart checkout (`src/modules/cart/services/checkout.ts`).
  - Notifications (`src/modules/notifications/services/staff.ts`), which fits the `staffContacts` read.
  - Orders (`src/modules/orders/services/crud.ts`, `src/modules/orders/services/notify.ts`, `src/modules/orders/services/purchase-hold-records.ts`).
  - Integration tests in the account, api-keys, cart, delivery and orders modules.
- `account` does not use `userService` for its own flows. It uses `accountUserService` in `src/modules/users/friends/account.ts`.

## Notes
- Controllers call through `userService`, never the bare functions.
- `updateById`, `activate`, `deactivate` and `removeById` load by id and ask the staff-role question first. `assignUserRole` and `revokeUserRole` are the role door and ask the grant itself.
- Steps that trust their caller are kept out of this surface on purpose, so a sibling module cannot reach them.
- The barrel never publishes a presenter function directly. Siblings that need to shape an account for a response go through `userService.toAccount`.
- HTTP, sessions, emails, rate limits and anti-automation stay in `account`. The files here enforce only what the document itself requires.
