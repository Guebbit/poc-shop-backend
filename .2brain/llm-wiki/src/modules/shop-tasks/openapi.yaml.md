---
source: src/modules/shop-tasks/openapi.yaml
source_sha256: 85c319e95d8971dcdfbd815546a3a763bb84fb543a266c6d5f58b1b77df13f94
context_sha256: a07acdc9f4ccc27436ef0a31e2e0470a11b6ed3224bb7327c3090fbb8197cff9
generated_at: 2026-12-14T14:10:06.874957+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (version `0.1.0`) for the `shop-tasks` module. It defines a single read-only endpoint that returns the open-work counts behind the staff navigation badges, so each badge matches the list on its screen.

## Key elements
- **Tag `Shop`** (`x-family: Running the shop`): the tag the module's operations are filed under.
- **`GET /shop-tasks/summary`** (`operationId: getShopWorkSummary`): requires `bearerAuth`. Returns `200` with a `ShopWorkSummary`, or `401` via the shared `Unauthorized` response from `shared/contracts/openapi.root.yaml`.
- **`ShopWorkSummary` schema**: an object with `additionalProperties: false`. All properties are integers with `minimum: 0`. Each key is present only if the caller may open the matching screen:
  - `salesOrders`: orders with `fulfillmentStatus=awaiting_shipment`. Needs `display:Order`.
  - `salesPayments`: the rows `GET /payments/attention` lists, all its sources together (each capped at 100). Transfers still awaited are excluded. Needs `display:Payment`.
  - `returns`: returns with `status=requested`. Needs `read:Return`.
  - `salesPreorders`: preorder fulfillment orders past their expected date (`late=true`). Needs `display:Order`.
  - `inventory`: stock levels at or under the low-stock threshold (`lowOnly=true`). Needs `read:StockLevel`.

## Relationships
- Sits beside `src/modules/shop-tasks/module.yaml` as the module's API contract. The graph links the two, but the contents of `module.yaml` are not shown here.

## Notes
- A count is omitted when the caller lacks permission. Zero is always sent as `0`, never left out.
- Counts are read as the caller's own jurisdiction, using a person's session and never an API key.
- The response is never cached, because it is one person's view.
- The count definitions mirror the lists of other screens, including `GET /payments/attention`, orders, returns, preorders and stock levels.
