---
source: src/modules/delivery/authorization-roles.yaml
source_sha256: 72245bef04174efe83907da64179a85ebc5254f5d4e1aa7a386d237336e46ad0
context_sha256: 3a01465f228db762aa8be2ede9a9d744bf642b51f82bba57feaddfc5484e11bf
generated_at: 2026-12-19T11:28:00.028958+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/authorization-roles.yaml

## Purpose
Declares which permissions each role holds from the delivery module. Its `grants` map is merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The file header points to `docs/understand/authorization-model.md` for background.

## Key elements
- `grants` is the top-level map from role name to a list of permission names.
- `manager` holds `DeliveryStart`. A comment says this lets a manager start fulfillment on a paid order through `POST /orders/{id}/process`.
- `warehouse` holds `DeliveryManagement` and `DeliveryStart`. A comment calls `DeliveryStart` the warehouse's own door for starting work on a paid order.
- `admin` holds `DeliveryManagement` and `DeliveryStart`.

## Relationships
- `src/modules/delivery/authorization.yaml` is the sibling file in the same module. The permission names granted here (`DeliveryManagement`, `DeliveryStart`) are presumably defined there, but this file doesn't show that.
- `src/modules/api-keys/authorization-roles.yaml` is the same kind of file for the api-keys module. Both contribute to the same generated file.

## Notes
- Don't edit `shared/rules/authorization-roles.generated.yaml` by hand. Change the per-module files and re-run `npm run regenerate`.
- Only `warehouse` and `admin` hold `DeliveryManagement`. `manager` holds only `DeliveryStart`.
- The header mentions "role and audience", but this file only has role entries under `grants`.
