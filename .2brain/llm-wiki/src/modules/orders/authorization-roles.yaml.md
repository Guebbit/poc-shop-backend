---
source: src/modules/orders/authorization-roles.yaml
source_sha256: 8814fb03314b3a2d5eb61230d475b8244fd4b45e2b958f443160e8a0ab8f308f
context_sha256: 9d5fa65b607a41c4c7adaa94e0271e9f28b92296770291290166bccded9db751
generated_at: 2026-12-14T13:18:11.115981+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/authorization-roles.yaml

## Purpose
Declares which permissions each role (and audience) holds from the orders module. Per its header comment, it is merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. Background is in `docs/understand/authorization-model.md`.

## Key elements
A single top-level `grants` map of role to a list of permission names:

- **manager**: `OrderDisplay`, `OrderCreation`, `OrderEditing`, `OrderRemoval`, `OrderExport` (the spreadsheet export is commented as being for reconciliation and the accountant).
- **warehouse**: `OrderDisplay`. The comment says packing needs the wide read, not the narrow `read:Order`.
- **support**: `PurchaseHoldDisplay` (the review list and badge previously reached through `read:User`) and `OrderDisplay` (the wide read). Placing and lifting a hold stays with the moderator.
- **moderator**: `PurchaseHoldDisplay`, `PurchaseHoldManagement`, `OrderDisplay`, `OrderEditing`.
- **admin**: `OrderDisplay`, `OrderCreation`, `OrderEditing`, `OrderRemoval`, `OrderOverride`, `OrderExport`, `PurchaseHoldDisplay`, `PurchaseHoldManagement`. This is the only role with `OrderOverride`.
- **unverified**: `OrderOwn`.
- **customer**: `OrderOwn`.

## Relationships
- Its neighbor `src/modules/orders/authorization.yaml` is in the same module. This file doesn't reference it directly. The two are presumably the module's permission definitions and role grants, but only the neighbor's contents can confirm that.

## Notes
- Edit this file, not the generated file named in the header comment (`shared/rules/authorization-roles.generated.yaml`). That file is rebuilt by `npm run regenerate`.
- `OrderDisplay` is the "wide" read, covering orders that are not the user's own. `OrderOwn` is the narrow, own-orders access given to `unverified` and `customer`.
- The comments for warehouse and support say the `OrderDisplay` grants fix the case where the narrow read was too restrictive for rows that are never the role's own.
- The moderator holds `OrderEditing` but not `OrderCreation` or `OrderRemoval`.
