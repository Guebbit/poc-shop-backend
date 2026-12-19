---
source: src/modules/shop/authorization-roles.yaml
source_sha256: 4f3330146c6fe155ca5f6022c29312bf6f822059e362d6f3987208d8bf97f0f6
context_sha256: 6c532485065843ba64bae9e4474f49eadca6baee27d6b16cf369d1982c3e91aa
generated_at: 2026-12-19T12:11:51.817730+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/authorization-roles.yaml

## Purpose
Declares what the shop module contributes to the authorization model: one new role (`warehouse`) and human-readable titles and descriptions for every role and audience the module touches. Per its header comment, it is merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. Background is in `docs/understand/authorization-model.md`.

## Key elements
- **`roles`** has one entry, `warehouse`:
  - `scope: tenant`
  - `after: manager`, which places it after `manager` in the role ordering.
  - `sets: [NoteAuthoring]`, the only permission set the file attaches to it.
  - Per its description, it records stock movements and advances consignments. It may not change prices or delete catalogue items.
- **`describe`** gives a `title` and `description` for each of these roles or audiences:
  - `manager`: what is for sale, prices, and order handling after arrival. It reads stock but does not move it.
  - `support`: messages and help with accounts. It may correct a customer's profile but may not ban or erase an account. It touches customers' accounts only, never a credential.
  - `editor`: everything the shop says and shows, in every registered language. That covers the catalogue record including price, the dictionary (including registering a new language), and translatable entity text. It excludes stock, delivery rules, orders and accounts.
  - `moderator`: accounts and placed orders. It may ban an account and reverse a bad charge.
  - `admin`: unrestricted within the tenant only, with no platform reach.
  - `system`: background and scheduled work, unrestricted within the tenant like `admin`. It is never assignable to an account.
  - `operator`: platform operator for health, metrics and the operational audit. It is not a super-admin and holds no tenant staff rule.
  - `guest`: not signed in, holds only what the storefront needs to render.
  - `unverified`: signed up but address unproven. It is `customer` minus the ability to spend.
  - `customer`: a buyer, and any signed-in account with a proven address, staff included.

## Relationships
- The graph neighbor is `src/modules/warehouse/module.yaml`. This file's `warehouse` role and its description of stock movements correspond to that module. The file content does not show how the two are wired together.

## Notes
- The `admin` description says it lists every tenant set that `customer` doesn't already give, by name, and that a check in `tests/cross-cutting/authorization-keys.test.ts` (`isUnrestrictedRole`) refuses any declared tenant rule the list omits. A new set therefore has to be added to that list.
- `unverified` becomes `customer` once `verifiedAt` is set, with nothing to grant or promote.
- Only a holder of `assign:Role` can change the `operator` account. Per the description, the only tenant role that holds it is the administrator, and the conformance suite asserts both halves of this.
- Banning is the moderator's job. Erasing an account belongs to the admin and the moderator, and it requires a freshly proved session.
- Most `describe` entries cover roles that are defined elsewhere. This file only supplies their wording, not their permissions.
