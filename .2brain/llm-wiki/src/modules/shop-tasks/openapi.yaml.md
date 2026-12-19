---
source: src/modules/shop-tasks/openapi.yaml
source_sha256: 1d83e310bfb13415fd98e125385abb5d3750a53924073e0cc02a465a38863de4
context_sha256: d0e3601a30854ee97d826fae6e64e605ecefcae001ffb7d7bffea825ffa3a6bf
generated_at: 2026-12-19T12:09:44.983800+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the `shop-tasks` module. It defines a single endpoint that returns the open-work counts behind the staff navigation badges. Each count matches what the corresponding screen's own list shows, so a badge and its screen never disagree.

## Key elements
- **Tag `Shop`** (`x-family: Running the shop`): groups the module's operations. The tag's description is about what staff have waiting, counted for navigation badges.
- **`GET /shop-tasks/summary`** (`getShopWorkSummary`): returns the caller's badge counts. It requires `bearerAuth`. It returns `200` with `ShopWorkSummary` or `401`, which references the shared `Unauthorized` response in `shared/contracts/openapi.root.yaml`.
- **`ShopWorkSummary` schema**: an object with `additionalProperties: false`. Each property is an integer with `minimum: 0`, and each is present only if the caller may open the matching screen:
  - `salesOrders`: orders with `fulfillmentStatus=awaiting_shipment`. Needs `display:Order`.
  - `salesPayments`: the rows `GET /payments/attention` lists, all kinds together. This equals the sum of `GET /payments/attention/counts`. Transfers still awaited are excluded. Needs `display:Payment`.
  - `returns`: returns with `status=requested`. Needs `read:Return`.
  - `salesPreorders`: preorder fulfillment orders past their expected date (`late=true`). Needs `display:Order`.
  - `inventory`: stock levels at or under the low-stock threshold (`lowOnly=true`). Needs `read:StockLevel`.

## Relationships
- `shared/contracts/openapi.root.yaml`: the only file this one references directly, through the `$ref` to its `Unauthorized` response.
- The description cites `GET /payments/attention` and `GET /payments/attention/counts`, so the counts must stay consistent with those endpoints. Neither endpoint is defined in this file.
- The other neighbors (`src/modules/stats/openapi.yaml`, `src/modules/tasks/openapi.yaml`, `src/modules/tax-rules/asyncapi.domain-events.yaml`) are not referenced in this file's content.

## Notes
- A count is omitted when the caller lacks permission for that screen. A zero count is sent as `0`, never left out. Clients must therefore treat a missing key as "no access", not as zero.
- Counts are read as the caller's own session. API keys are not used, so the counts reflect the caller's own jurisdiction.
- The response is never cached, because it is one person's view.
