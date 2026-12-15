---
source: src/modules/inventory/authorization.yaml
source_sha256: 19ba2c8372a7dc3702c166b5fd6a3a704fd3422dc39ebdb8d9869c7232082ad4
context_sha256: fc6534b14cf2aedf97e7f65a8dfd19b90a425413d9193f81434037beca4a7c4b
generated_at: 2026-12-14T12:38:05.874056+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/authorization.yaml

## Purpose
Declares the inventory module's authorization vocabulary: the non-CRUD actions it adds, the individual permission rules (action + subject), and named sets that bundle those rules. Roles are not defined here. They are defined in the neighboring `authorization-roles.yaml`.

## Key elements
- **`actions:`** lists one custom action, `sweep`. It clears expired reservation holds on a schedule. It creates no noun, and no row update names it.
- **`rules:`** has four permission entries. Each has an `action`, `subject`, `module: inventory`, `scope: tenant`, and a `description`.
  - `read:StockLevel` reads stock levels and the movements behind them.
  - `create:StockMovement` records a receipt or an adjustment. Stock never moves without one.
  - `update:StockLevel` edits a product's stock level, i.e. sets its preorder limit. The counters change only through stock movements.
  - `sweep:StockLevel` clears expired reservation holds. It guards the one route that does this on a schedule (see `src/modules/inventory/routes.ts`).
- **`sets:`** has three named bundles of rules, referenced as `action:Subject`.
  - `InventoryDisplay` contains `read:StockLevel`.
  - `InventoryManagement` contains `create:StockMovement` and `update:StockLevel`.
  - `InventorySweep` contains `sweep:StockLevel`.

## Relationships
- `authorization-roles.yaml` is the neighboring file. The `sweep` comment says that, among preset roles, only `admin` holds the permission, and holds it by name like every other key. The role definitions live in that file, so this page does not describe them.

## Notes
- `sweep` is not a CRUD verb. It is declared under `actions:` so it can be used in a rule.
- Every rule is scoped to `tenant`.
- Stock counters have no direct edit permission. The only write on `StockLevel` is `update`, which covers the preorder limit. Quantities change through `create:StockMovement`.
