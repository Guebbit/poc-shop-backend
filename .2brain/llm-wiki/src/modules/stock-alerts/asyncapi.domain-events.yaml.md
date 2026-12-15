---
source: src/modules/stock-alerts/asyncapi.domain-events.yaml
source_sha256: a3d49a83205eb410953a6f191f07f7eb44218a4f4881e7822f1cf0b9527412b9
context_sha256: 9aa7a2ce6daa20e39cf430c94f113bfc0d0538ae4b09134b18f9846cc3b96884
generated_at: 2026-12-14T14:18:58.354468+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/asyncapi.domain-events.yaml

## Purpose
AsyncAPI fragment declaring the domain events the stock-alerts module emits. It is merged into the shared `domain-events` section (`shared/contracts/asyncapi.domain-events.yaml`), is backend-only, and is not a standalone document. At present it defines a single event: a buyer who asked to be notified about stock was notified.

## Key elements
- **Channel `domain.stock_alert.sent`**: address `stock_alert.sent`, `x-transport: outbox`. It carries the `StockAlertSentDomainEvent` message.
- **Operation `domainStockAlertSent`**: `action: send` on that channel. It means the mail is queued and the request is gone.
- **Message `StockAlertSentDomainEvent`** (title "Stock alert sent"): its payload is `StockAlertSentDomainEventPayload`.
- **Schema `StockAlertSentDomainEventPayload`**: an object with no extra properties allowed. All three fields are required:
  - `userId` (string)
  - `productId` (string)
  - `titles` (map of locale to string, giving the product's name per locale)

## Relationships
- Sits next to `src/modules/stock-alerts/module.yaml`, the module's own definition, which this fragment complements by describing the events the module emits. The fragment itself references nothing outside this file apart from the shared document it is merged into.
- The `$ref`s are all internal (`#/components/...`, `#/channels/...`), so they resolve only after the fragment is merged into the shared contract.

## Notes
- The event is published through the outbox in the same transaction that deletes the alert request. The inbox row therefore exists exactly when the request does not.
- `titles` is carried in the payload so the inbox row can still name the product after the product is deleted.
