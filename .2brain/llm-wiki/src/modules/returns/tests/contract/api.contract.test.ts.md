---
source: src/modules/returns/tests/contract/api.contract.test.ts
source_sha256: 05be657fac0ed5de2616256ecf7bfc2e4b00f7abba6ac8024803ec1215f1b02c
context_sha256: 629419bfae8c27d38470899d7c25942c81d4ebf1bfc915635504556029fb4933
generated_at: 2026-12-14T14:06:18.514766+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/returns` HTTP API. Requests go over real HTTP, and importing `@tests/contract` makes every response get checked against the API spec automatically. The tests make sure each contract branch is reached: the 201 with its `Location` header, a withdrawal before dispatch (which yields an already-closed return), staff decisions, and the refusals a client has to handle.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `customerWithOrder(status)`: logs in a customer, creates a product (price `20.00`) and an order of 2 units in the given status. For `shipped` or `delivered`, the order is created as `processing` and then moved with `carryOrderTo`, so real shipments exist.
- `describe('POST /returns')`:
  - A withdrawal on shipped goods returns 201 with a `Location` header, and the return is born `approved` with every `actions` flag false.
  - A withdrawal on a paid order returns 201 with a return born `closed` and no lines, and the order becomes `canceled`.
  - The withdrawal then appears in `GET /returns?orderId=`.
  - Refusals: 422 `RETURN_LINES_INVALID` for more units than the order held; 422 for an unknown reason or an unknown body field; 409 `RETURN_ORDER_NOT_RETURNABLE` for a canceled order; 404 for an order that isn't the caller's.
- `describe('GET /returns and GET /returns/{id}')`:
  - Lists the caller's own returns and fetches one by id.
  - Omits returns of orders staff deleted.
  - List items contain only the table's fields. They never include `note`, `declineMessage`, `lines` or `returnPostage`, and they carry per-role `actions`.
  - The `proofOfSending` boolean filter and `sort=-proofOfSendingAt` work.
  - A comma-separated `sort` is accepted, and a field outside the enum gets 422.
  - Another user's return gets 404.
- `staffUser(role)` / `staffAccounts`: create a staff user with a verified, unique email, so a test can age their session.
- `requested()`: sets up a `requested` return and a manager to decide it. The visible part is cut off.
- `withdrawn()` and `PROOF` are used in the proof-of-sending test, but they are defined outside the visible excerpt.

## Relationships
- `@tests/contract` (the `tests/support/contract.ts` side-effect import) enables the automatic spec validation.
- `tests/support/api.ts` supplies `api`, `authenticateAs`, `authenticateAsRole`, `loginBearer` and `staleBearerFor`.
- `tests/support/callers.ts` supplies `asAdmin` and `callerContextAs`. The latter is used to build an admin caller context when deleting an order in the "leaves out the return of an order staff deleted" test.
- Factories: `users/tests/factories` (`createUser`), `products/tests/factories` (`createProduct`), `orders/tests/factories` (`createOrder`, `forceOrderStatus`, `toOrderItem`) and `delivery/tests/factories` (`carryOrderTo`, `fulfillmentOrdersOf`).
- `@modules/orders` (`orderService`) and `@modules/delivery` (`deliveryService`) provide the service calls used in setup.
- `@modules/users` provides the `UserDocument` type.
- `@types` provides `OrderStatus`.
- `../../repository` provides `returnRepository`, which the tests import directly.

## Notes
- Several imports (`loginBearer`, `staleBearerFor`, `deliveryService`, `asAdmin`, `fulfillmentOrdersOf`, `returnRepository`, `UserDocument`) are not used in the visible portion. They are presumably used in the rest of the file.
- Order states that can't be reached through the API are set up with `forceOrderStatus` or `carryOrderTo` rather than through the endpoints.
