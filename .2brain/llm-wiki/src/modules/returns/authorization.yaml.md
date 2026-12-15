---
source: src/modules/returns/authorization.yaml
source_sha256: a0efbf19946889bf7fb4e1ae8f5d46d2671da89726c863085892cc9e25f4fce1
context_sha256: 22854cabca685300a882dd3ac9b75c0cb6310e391ec894380816598780592c1a
generated_at: 2026-12-14T13:59:17.940981+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/authorization.yaml

## Purpose
Declares the authorization model for the `returns` module: one custom action (`receive`), three tenant-scoped rules on the `Return` subject, and three permission sets that bundle those rules for assignment. It splits "see returns", "decide returns" and "receive returned goods" into separate grants.

## Key elements
- **Action `receive`**: records that returned goods arrived. This puts the units back on sale and pays the customer back. It is separate from `update`, which is the narrower decision to approve a return.
- **Rule `read:Return`** (scope `tenant`): read every return in the shop, i.e. the staff queue.
- **Rule `update:Return`** (scope `tenant`): approve or decline a return request with a reason. It also covers cancelling an approved return whose goods never came, and opening a return or recording a withdrawal on a buyer's behalf.
- **Rule `receive:Return`** (scope `tenant`, `stepUp: critical`): record that the goods arrived, or the buyer's proof of sending. On a withdrawal, this opens the refund first.
- **Set `ReturnDisplay`**: contains `read:Return`.
- **Set `ReturnManagement`**: contains `update:Return`.
- **Set `ReturnReceiving`**: contains `receive:Return`.

## Relationships
- `src/modules/returns/authorization-roles.yaml` is the sibling file in the same module. Its roles would presumably reference the sets defined here, but its content isn't shown.
- `src/modules/payments/authorization.yaml` is referenced only by comment. The `critical` step-up on `receive:Return` is described as the "same tier as `create:Refund`", which implies that rule lives in the payments authorization file.

## Notes
- **There is no own-rows rule on `Return`.** A customer making or reading their own return only needs to be signed in, as with an order's own cancel. "Own" is decided by who owns the **order**. A return is keyed by `orderId`, not `userId`, so erasing an account leaves the record with no personal link.
- `receive` is deliberately narrower than `update:Return`, like `start:Shipment` versus `update:Order`. The warehouse can say a parcel arrived without being handed the decision on whether the return was owed.
- `stepUp: critical` is set because receiving pays the customer back. The comment's reasoning is that a stolen access token proves nothing about how recently its holder entered their password.
