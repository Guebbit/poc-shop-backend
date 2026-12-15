---
source: src/modules/shop/authorization-roles.yaml
source_sha256: 4f3330146c6fe155ca5f6022c29312bf6f822059e362d6f3987208d8bf97f0f6
context_sha256: d97ebafee6318cef668fafb37de8d492e445be703fb1ca111fe834c614954842
generated_at: 2026-12-14T14:14:01.935556+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/authorization-roles.yaml

## Purpose
Declares what the shop module contributes to the authorization model: one new role (`warehouse`) and human-readable titles and descriptions for the shop's roles and audiences. Per the header comment, it is merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. Background is in `docs/understand/authorization-model.md`.

## Key elements
- **`roles`** — roles this module defines. It currently holds one entry:
  - `warehouse`: scope `tenant`, placed `after: manager`, with the set `NoteAuthoring`. It covers stock and consignment work: recording movements and advancing consignments. It may not change prices or delete catalogue items.
- **`describe`** — a title and description for each role or audience, keyed by name:
  - `manager`: catalogue, pricing and order handling. Reads stock but does not move it.
  - `support`: messages and accounts needing help. May correct a customer's profile. May not ban or erase an account, and works on customer accounts only, never credentials.
  - `editor`: all shop content in every registered language. This covers the catalogue record including price, the dictionary including registering a new language, and translatable fields. It excludes stock, delivery rules, orders and accounts.
  - `moderator`: accounts and post-placement order handling. May ban an account and reverse a charge. Customer accounts only, never credentials.
  - `admin`: unrestricted within the tenant only, never the platform.
  - `system`: background or scheduled actors. Unrestricted within the tenant like `admin`, and never assignable to an account.
  - `operator`: platform operations (health, metrics, operational audit incidents). Not a super-admin and holds no tenant staff rule.
  - `guest`: not signed in, holds only what the storefront needs to render.
  - `unverified`: a signed-up account whose address is unproven. It is `customer` minus the ability to spend.
  - `customer`: a verified signed-in account. Lists what it may read of the shop and the set that lets it spend a basket.

## Relationships
- `src/modules/shop/personas.yaml` is a sibling shop-module file. Nothing in this file references it directly, so no concrete interaction is visible here.

## Notes
- This file does not hold the grants themselves, apart from `warehouse`'s `NoteAuthoring`. It carries descriptions, and the effective rules come from the generated shared file. Edit this source and re-run `npm run regenerate` rather than editing the generated output.
- The `admin` description says every tenant set that `customer` does not already give must be listed by name. `tests/cross-cutting/authorization-keys.test.ts` (`isUnrestrictedRole`) rejects any declared tenant rule missing from that list. Adding a new tenant set therefore requires updating the admin list.
- `admin` is tenant-scoped and `operator` holds no tenant staff rule, so no single role reaches both scopes. Only a holder of `assign:Role` can change the operator account, and among tenant roles that is only the administrator. The conformance suite asserts both halves.
- `unverified` becomes `customer` when `verifiedAt` is set, with no grant or promotion step.
- The `support` and `moderator` descriptions say a ban or erase expects a freshly proved session. The `support` text assigns banning to the moderator and erasing to the admin and the moderator.
