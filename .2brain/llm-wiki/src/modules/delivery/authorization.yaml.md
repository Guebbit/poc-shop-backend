---
source: src/modules/delivery/authorization.yaml
source_sha256: 7827b01152548cd7795fae7bc04be04ba228133ef44fe327807324a8321c57e1
context_sha256: 4babca09121dccf6b6482f2078a110f9cdaeffedf866043b88912721ededc060
generated_at: 2026-12-14T12:28:33.564063+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/authorization.yaml

## Purpose
Declares the delivery module's authorization surface: one custom action (`start`), two permission rules on the `Shipment` subject, and two named rule sets that bundle those rules. It exists so the warehouse can be granted narrow rights (begin fulfilling a paid order) without the broader `update:Order` grant.

## Key elements
- **`actions`**: registers a new action `start`, which moves a paid order into `processing` before any shipment exists.
- **Rule `update:Shipment`** (module `delivery`, scope `tenant`): covers cutting a shipment from a fulfillment order, recording arrival, correcting tracking codes, reporting lost or damaged parcels, and holding or releasing a fulfillment order.
- **Rule `start:Shipment`** (module `delivery`, scope `tenant`): covers beginning to fulfill a paid order, i.e. the move into `processing`.
- **Set `DeliveryManagement`**: contains `update:Shipment`.
- **Set `DeliveryStart`**: contains `start:Shipment`.

## Relationships
- `src/modules/delivery/authorization-roles.yaml` is the sibling file in the same module. By convention it would assign these sets to roles, but its contents aren't shown here.
- `src/modules/cart/module.yaml` is a graph neighbor. No direct interaction is visible in this file.

## Notes
- Comments in the file say `start:Shipment` gates `POST /orders/{id}/process`. That endpoint calls `markProcessing` in `src/modules/orders/services/status.ts`.
- The `paid → processing` transition is `system`-only in `src/modules/orders/domain/lifecycle.ts`.
- `start` is deliberately narrower than `update:Order`, which lets an admin rewrite the order outright.
- Both rules are `tenant`-scoped.
