---
source: src/modules/inventory/authorization.yaml
source_sha256: 19ba2c8372a7dc3702c166b5fd6a3a704fd3422dc39ebdb8d9869c7232082ad4
context_sha256: 6a16c687aa15d42b359cba8f0a4d6b5adc5d8b2b29101ab9094b8a17a6b1f2b6
generated_at: 2026-12-19T11:30:27.024066+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/authorization.yaml

## Purpose
Declares the inventory module's permission model: the custom action verbs, the individual permission rules (action + subject), and the named sets that bundle those rules. It is the source of truth for what can be authorized within inventory.

## Key elements
- **`actions`**: Lists non-CRUD verbs. Only `sweep` is declared. It clears expired reservation holds on a schedule and has no associated noun to create.
- **`rules`**: Each rule has `action`, `subject`, `module: inventory`, `scope: tenant` and a `description`.
  - `read:StockLevel`: read stock levels and the movements behind them.
  - `create:StockMovement`: record a receipt or adjustment. Stock never changes without one.
  - `update:StockLevel`: edit a product's stock level (set its preorder limit). The counters change only through stock movements.
  - `sweep:StockLevel`: clear expired reservation holds.
- **`sets`**: Named bundles of rules.
  - `InventoryDisplay`: `read:StockLevel`.
  - `InventoryManagement`: `create:StockMovement` and `update:StockLevel`.
  - `InventorySweep`: `sweep:StockLevel`.

## Relationships
- The neighbors `authorization-roles.yaml` and `openapi.yaml` are not shown, so the exact link is not visible here. A comment says `sweep` is granted to no preset role except `admin`, who holds it by name like every other key. That points to the roles file.
- A comment says `sweep` guards the one route that clears expired reservation holds on a schedule.

## Notes
- All rules are tenant-scoped.
- `sweep` is meant for the scheduled expiry tick, not as a tool for an ordinary role. `InventorySweep` is a separate set, so it can be granted on its own.
- Stock levels are read and have their preorder limit edited through `StockLevel`. Quantities change only by creating `StockMovement` records.
