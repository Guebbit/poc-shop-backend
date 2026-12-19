---
source: src/modules/delivery/authorization.yaml
source_sha256: 7827b01152548cd7795fae7bc04be04ba228133ef44fe327807324a8321c57e1
context_sha256: 0e8ba2a16aa654f91164b9f32037f613ffef55ec55c3f11de3e99933f1ce53d7
generated_at: 2026-12-19T11:28:10.593478+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/authorization.yaml

## Purpose
Declares the delivery module's authorization surface: one new action (`start`), two permission rules on the `Shipment` subject, and two named permission sets that bundle those rules. It exists so the warehouse can be granted narrow rights (shipment handling, and starting fulfillment of a paid order) without being given the broader `update:Order` grant.

## Key elements
- **`actions`**: declares `start`, which moves a paid order into `processing`. It is narrower than `update:Order`, which lets an admin rewrite the order outright.
- **Rule `update:Shipment`** (module `delivery`, scope `tenant`): cut a shipment from a fulfillment order, record its arrival, correct its tracking code, report a parcel lost or damaged, and hold or release a fulfillment order.
- **Rule `start:Shipment`** (module `delivery`, scope `tenant`): begin fulfilling a paid order, i.e. the move into `processing`, before any parcel exists.
- **Set `DeliveryManagement`**: contains `update:Shipment`.
- **Set `DeliveryStart`**: contains `start:Shipment`.

## Relationships
- **`src/modules/orders/module.ts`**: the comments tie `start:Shipment` to the orders module. The rule gates `POST /orders/{id}/process`, the endpoint that moves a paid order into `processing`. The comments also say that the `paid → processing` transition is `system`-only in the orders module's own lifecycle rules.
- **`src/modules/delivery/authorization-roles.yaml`**: a sibling file in the same module. The sets defined here (`DeliveryManagement`, `DeliveryStart`) are presumably what it assigns to roles, but this file doesn't show that.
- **`src/modules/delivery/asyncapi.webhooks.yaml`**: the content here shows no direct interaction.

## Notes
- `start` is attached to the `Shipment` subject even though no shipment exists yet when it applies. The rule gates an order-status move.
- Both rules use `scope: tenant`.
- Each set holds exactly one rule, so the two grants can be given out separately.
