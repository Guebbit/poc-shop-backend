---
source: src/modules/orders/authorization.yaml
source_sha256: c65279a95221ea3cadf89712375d1e811a3044c2ed4d030b348b6334670f592b
context_sha256: 406bc2a2dc66e5b8bb8868e27ca8db55c3acc1ecb662ba12e9275f2e120885c7
generated_at: 2026-12-14T13:18:19.072921+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/authorization.yaml

## Purpose
Declares the authorization surface of the `orders` module in YAML. It defines two custom actions, the permission rules for `Order` and `PurchaseHold` subjects, and named sets that bundle those rules.

## Key elements
- **`actions`**: custom actions beyond the standard ones.
  - `override` skips the normal lifecycle gate to force a delivery move or correct a status by hand, with a recorded reason.
  - `export` takes every customer's order out of the application as a file.
- **`rules`**: each rule has `action`, `subject`, `module: orders`, `scope: tenant` and a `description`. The rules are:
  - `Order`:
    - `read` is limited to the caller's own orders. It has `credential: false` and the conditions `userId: $caller.id` and `deletedAt: null`.
    - `display` reads every order in the shop. Support and warehouse staff use it.
    - `create` raises an order on someone else's behalf. The description says checking out is not this key.
    - `update` moves an order along its status path.
    - `delete` removes an order.
    - `override` has `stepUp: critical`.
    - `export` produces a CSV that includes customer emails. It has `stepUp: sensitive`, and its description says an API key cannot use it because the step-up needs a person.
  - `PurchaseHold`:
    - `read` shows which accounts are held or flagged for review.
    - `update` pauses or lifts a customer's checkout.
- **`sets`**: named bundles, each wrapping a single rule.

| Set | Rule |
|---|---|
| `OrderOwn` | `read:Order` |
| `OrderDisplay` | `display:Order` |
| `OrderCreation` | `create:Order` |
| `OrderEditing` | `update:Order` |
| `OrderRemoval` | `delete:Order` |
| `OrderOverride` | `override:Order` |
| `OrderExport` | `export:Order` |
| `PurchaseHoldDisplay` | `read:PurchaseHold` |
| `PurchaseHoldManagement` | `update:PurchaseHold` |

## Relationships
- `authorization-roles.yaml` is the sibling file in the same module. This file defines the rules and sets, so that file presumably grants them to roles. The content here doesn't show that.

## Notes
- Rules are identified as `action:Subject` (for example `read:Order`), and sets refer to rules by that key.
- `read:Order` is the only rule with `conditions`. It limits access to the caller's own, non-deleted orders. Seeing every order needs the separate `display` action.
- Only `override` (`critical`) and `export` (`sensitive`) require step-up authentication. The comments say this is because a stolen access token says nothing about how recently the user typed their password. They also say that exporting everyone's orders needs at least as much proof as the self-service `POST /account/export`, which is also `sensitive`.
- The `override` comment says it shares its step-up tier with `create:Refund`. That rule is not in this file.
