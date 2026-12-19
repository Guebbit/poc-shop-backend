---
source: src/modules/orders/authorization.yaml
source_sha256: c65279a95221ea3cadf89712375d1e811a3044c2ed4d030b348b6334670f592b
context_sha256: 1323224f4f579dcf7836dce27dfd80a1c97527413ff91343af727ea8f3d25776
generated_at: 2026-12-19T11:39:59.435821+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/authorization.yaml

## Purpose
Declares the orders module's authorization vocabulary in YAML. It lists the custom actions, the permission rules (action + subject), and the named sets that bundle those rules. The sets are the units that can be granted to users.

## Key elements
- **`actions`**: adds two actions beyond the standard ones.
  - `override` skips the normal lifecycle gate, with a recorded reason.
  - `export` takes every customer's order out of the application as a file.
- **`rules`**: each has `action`, `subject`, `module: orders`, `scope: tenant` and a `description`. Some also have `conditions`, `credential` or `stepUp`.
  - **Order rules**:
    - `read:Order` is limited to the caller's own orders. It uses conditions `userId: $caller.id` and `deletedAt: null`, and sets `credential: false`.
    - `display:Order` reads every order in the shop. It is meant for the support desk and the warehouse.
    - `create:Order` raises an order on someone else's behalf. Checking out is not this key.
    - `update:Order` moves an order along its status path.
    - `delete:Order` removes an order.
    - `override:Order` has `stepUp: critical`.
    - `export:Order` exports all orders as a CSV, customer emails included. It has `stepUp: sensitive`, and an API key cannot use it because the step-up needs a person.
  - **PurchaseHold rules**:
    - `read:PurchaseHold` shows which accounts are held or flagged for review.
    - `update:PurchaseHold` pauses or lifts a checkout.
- **`sets`**: each set has one rule.
  - Order sets: `OrderOwn`, `OrderDisplay`, `OrderCreation`, `OrderEditing`, `OrderRemoval`, `OrderOverride`, `OrderExport`.
  - PurchaseHold sets: `PurchaseHoldDisplay` and `PurchaseHoldManagement`.

## Relationships
- `src/modules/orders/authorization-roles.yaml` is the sibling file in the same module. It is the likely place where these sets are assigned to roles, though that file's content isn't shown here.
- `src/modules/delivery/module.ts`, `src/modules/delivery/openapi.yaml` and `src/modules/invoicing/module.ts` are graph neighbors. Their content isn't shown, so the exact interaction is not visible from this file. The `override` action is described as forcing a delivery move, which fits the delivery module as a consumer. The comments also say `create:Refund` uses the same step-up reasoning, and `create:Refund` is not defined in this file.

## Notes
- `read:Order` (own orders) and `display:Order` (all orders) are separate rules. Holding one does not give the other.
- `create:Order` is for raising orders on behalf of others, not for normal checkout.
- `stepUp` tiers: `override` needs `critical`, and `export` needs `sensitive`. The comments say this matches the account self-export (`POST /account/export`), which is also `sensitive`.
- The comments say `override` exists as its own action so that bypassing the ordinary rule is visible, rather than being hidden under `update`.
