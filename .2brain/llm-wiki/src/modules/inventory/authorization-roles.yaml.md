---
source: src/modules/inventory/authorization-roles.yaml
source_sha256: b4b8e7510f99a7494526cfbe64af8683f444d722f0ae8bad297af1e002ee9ef9
context_sha256: 50ef088d491a23090decaee468780d11473e4c6bed343128b44313753981ad07
generated_at: 2026-12-14T12:37:56.345706+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/authorization-roles.yaml

## Purpose
Declares which authorization permissions each role holds from the inventory module. Its entries are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The authorization model is described in `docs/understand/authorization-model.md`.

## Key elements
The top-level `grants` key maps role names to lists of permission names:

- `manager`: `InventoryDisplay`
- `warehouse`: `InventoryDisplay`, `InventoryManagement`
- `admin`: `InventoryDisplay`, `InventoryManagement`, `InventorySweep`

Each higher-privilege role in this file holds a superset of the permissions listed for the roles above it. `InventorySweep` is held only by `admin`.

## Relationships
- `src/modules/inventory/authorization.yaml` is the sibling authorization file in the same module. The permission names used here (`InventoryDisplay`, `InventoryManagement`, `InventorySweep`) are presumably defined there, but this file's content doesn't show that.

## Notes
- The header comment says the generated file `shared/rules/authorization-roles.generated.yaml` is produced by `npm run regenerate`. Edit this source file and re-run the command instead of editing the generated output.
- The file lists grants only. Role definitions are not in this file.
