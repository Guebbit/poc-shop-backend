---
source: src/modules/returns/authorization.yaml
source_sha256: a0efbf19946889bf7fb4e1ae8f5d46d2671da89726c863085892cc9e25f4fce1
context_sha256: 7ae7a1759187d4b8e2da575b0cc540e97d61517b150e87a9e4c2b0d7d886b43a
generated_at: 2026-12-19T12:06:31.341431+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/authorization.yaml

## Purpose
Declares the permission model for the `returns` module: one custom action (`receive`), three tenant-scoped rules on the `Return` subject, and three permission sets that bundle those rules for assignment to roles.

## Key elements
- **`actions: receive`**: a module-specific action meaning returned goods arrived. It puts the units back on sale and pays the customer back.
- **`read:Return`** (scope `tenant`): read every return in the shop, i.e. the staff queue.
- **`update:Return`** (scope `tenant`): decide a return request (approve, or decline with a reason). It also covers cancelling an approved return whose goods never came, and opening a return or recording a withdrawal on a buyer's behalf.
- **`receive:Return`** (scope `tenant`): record that the goods arrived, or the buyer's proof of sending. On a withdrawal, this opens the refund first. It carries `stepUp: critical`.
- **Sets**:
  - `ReturnDisplay` contains `read:Return`.
  - `ReturnManagement` contains `update:Return`.
  - `ReturnReceiving` contains `receive:Return`.

## Relationships
- `authorization-roles.yaml` sits beside this file in the same module. Roles there presumably reference the sets defined here (`ReturnDisplay`, `ReturnManagement`, `ReturnReceiving`). The linkage itself isn't visible in this file.

## Notes
- There is deliberately no own-rows rule on `Return`. A customer making or reading their own return only needs to be signed in, as with an order's own cancel. Ownership is decided by the owning **order**. Returns are keyed by `orderId`, not `userId`, so erasing an account leaves no personal link on the record.
- `receive` is deliberately narrower than `update`, in the same way `start:Shipment` is narrower than `update:Order`. A warehouse can confirm a parcel arrived without being given the decision on whether the return was owed.
- `stepUp: critical` is on `receive:Return` because receiving pays the customer back. It is the same tier as `create:Refund`, so a stolen access token isn't enough to trigger it.
- Each set holds exactly one rule, so approving, reading and receiving can be granted separately.
