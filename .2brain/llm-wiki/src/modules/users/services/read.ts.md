---
source: src/modules/users/services/read.ts
source_sha256: 4c0451f1c788d877dd8943cb989c03e5f9f13e1164b5889dfe8833a7f5ea0032
context_sha256: 46838484eee1f4f154985754e939c3e16b1375819f4f54748f2e656f617a3503
generated_at: 2026-12-14T14:40:42.431976+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/read.ts

## Purpose
Read-side service functions for the users module: admin search, single-document lookups, staff contact resolution, and conversion of user documents or rows into the contract shapes (`User`, `UserListItem`) returned to callers. It sits between the user repository, the access service (roles) and the presenter.

## Key elements
- `search(filters)` – Delegates to `userRepository.search` with `UNSCOPED`, so `active` is an ordinary searchable filter independent of `deletedAt`. No tenant filter is applied. Returns `{ items: UserWire[], meta: PaginatedMeta }`.
- `getById(id?)` – Returns `undefined` when no id is given, otherwise the document (a `null` result becomes `undefined`).
- `StaffContact` – Interface with `id`, `email` and `locale`.
- `staffContacts(ids)` – Returns `[]` for empty input. Otherwise it calls `userRepository.findStaffContacts` and maps results to `StaffContact`, with locale falling back to `getDefaultLocale()`. Per its doc comment, only live, enabled accounts with an authenticator app armed are included; the repository does that filtering.
- `toUserContract(user, caller)` – For one loaded document, fetches current roles via `accessService.rolesOf(id, DEPLOYMENT_TENANT_ID)`. It then builds `actions` with `userActionsFor` and returns `presentUser(...)`.
- `toUserListItems(rows, caller)` – Batch version for a page of `UserWire` rows. It makes one `rolesOfMany` query and one `staffHoldersAmong` call, with no per-row lookups. Each row goes through `presentUserListItem` with its actions.
- `findByEmail(email)` – Calls `userRepository.findOneWithCredentials({ email })`. Resolves to the document, or `null`/`undefined` when none matches.

## Relationships
- **`../repository`** – `userRepository` supplies `search`, `findById`, `findStaffContacts` and `findOneWithCredentials`.
- **`@infrastructure/persistence/create-repository`** – Provides the `UNSCOPED` marker used by `search`.
- **`@infrastructure/persistence/search`** – Provides the `PaginatedMeta` type.
- **`@modules/access`** – `accessService` provides role and staff-holder lookups.
- **`@kernel/access/tenant`** – `DEPLOYMENT_TENANT_ID` is the tenant passed to the role lookups.
- **`../presenter`** – `presentUser` and `presentUserListItem` shape the output.
- **`./actions`** – `userActionsFor` computes the per-caller `actions`.
- **`../model`** – Supplies the `UserDocument` and `UserWire` types.
- **`@infrastructure/i18n`** – `getDefaultLocale` provides the locale fallback for `staffContacts`.

## Notes
- `findByEmail` includes credentials deliberately. The callers (reset-request and setup-request) push a token onto the document, and `select: false` would leave that field undefined.
- The users model has no tenant field, so `search` applies no tenant filter. The doc comment explains that each tenant is its own database.
- The list rows (`UserListItem`) are a smaller shape than `User`. Full details come from the detail read, which `toUserContract` serves.
- A user document holds no role of its own. Roles are always resolved fresh from the membership store.
