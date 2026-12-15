---
source: src/modules/delivery/services/ship-gate.ts
source_sha256: a2661826a0a95e44beb1100c255724709c2619be037f3314257f76c6942b1f30
context_sha256: 1cad8584e9b50eba19f92fcacef7cffff636f0c7c49f554fd1d76a0a78ba7e65
generated_at: 2026-12-14T12:34:07.662762+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/services/ship-gate.ts

## Purpose
Holds the single order-state question shared by the ship door, the fulfill door and their `actions` flags: may a shipment leave an order in this status? It also holds the shared "may this caller make the `paid → processing` move" step, since both acts make that move themselves. It is kept separate from `ship.ts`, `fulfill.ts` and `actions.ts` so none of them imports another.

## Key elements
- `isOpenForShipment(status, mayStart)`: returns true if `canShip(status)`, or if the caller may start fulfillment and `canProcessOrder(status)` holds (the `paid` case).
- `gateOrderForShipment(status, mayStart)`: the gate both acts run first. It throws `ActRefusal` through `refuse` in this order:
  - 409 `DELIVERY_NOT_SHIPPABLE` if payment is not settled (never paid, or canceled).
  - 403 via `refuseUnearnedStart` for a `paid` order the caller may not start.
  - 409 `ORDER_NOT_PROCESSING` for any other status that is not open (for example `shipped` or `delivered`).
- `mayStartFulfillment(context)`: returns `holds(context.caller, 'start', 'Shipment')`.
- `refuseUnearnedStart(status, mayStart)`: throws an `ActRefusal` wrapping a 403 `generateReject` (`generic.error-forbidden`) when the order is `paid` and the caller lacks `start:Shipment`. It does nothing for other statuses.
- `auditUnearnedStart(context, reject, fulfillmentOrderId)`: if `reject.status` is 403, calls `auditForbidden` with target type `fulfillment_order` and metadata `{ reason: 'missing_permission', permission: 'start:Shipment' }`. Otherwise it does nothing.

## Relationships
- `@kernel/ability` (`src/kernel/ability.ts`): provides `holds`, used to check `start:Shipment`.
- `@modules/orders` (`src/modules/orders/index.ts`, with the domain logic in `src/modules/orders/domain/lifecycle.ts`): provides the status predicates `canShip`, `canProcessOrder` and `paymentSettled`.
- `./act` (`src/modules/delivery/services/act.ts`): provides `ActRefusal` and `refuse`, which carry the refusals out of the acts.
- `@infrastructure/http/response` (`src/infrastructure/http/response.ts`): provides `generateReject` and the `ResponseReject` type.
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): provides `t` for the 403 message.
- `@infrastructure/observability/forbidden` (`src/infrastructure/observability/forbidden.ts`): provides `auditForbidden`.
- `@types` (`src/types/index.ts`, with `CallerContext` in `src/types/auth-context.ts`): provides `CallerContext` and `OrderStatus`.
- `ship.ts` and `fulfill.ts`: the acts that use the gate. `actions.ts` uses it for its flags. This file does not import them. The header comment names them as its consumers.

## Notes
- Gate order matters. Payment is checked first, then the unearned-start 403, then general openness, so each cause gets its own answer.
- `mayStartFulfillment` is meant to be read before the act's transaction opens, so a retried transaction cannot change the result.
- `auditUnearnedStart` is meant to run after the act, not inside it, so the audit row is written once even if the transaction retries. It relies on the act's 403 being only the unearned-start refusal.
- `update:Shipment` alone does not cover shipping from `paid`, because the act makes the `paid → processing` move for the caller. That move needs `start:Shipment`.
