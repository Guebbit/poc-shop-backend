---
source: tests/support/shopper-routes.ts
source_sha256: da5dcb99196f4ce5bbaac00af4ffa92b9cc178ecde5155dcca23bcff9a4a5072
context_sha256: 5b38f723399539c930f365d47aef7055223e015345e198989aa9a06fc4121869
generated_at: 2026-12-14T16:06:16.045512+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/shopper-routes.ts

## Purpose
Decides which seeded role a spec-walking test should send as when calling an API operation. The suites normally send as an administrator so that any refusal comes from the controller itself rather than a permission gate. A few routes act on the caller's own basket or order, so those are sent as a customer.

## Key elements
- `SHOPPER_ROUTE` (module-private regex): matches paths starting with `/cart`, `/account/2fa`, `/payments/{id}/confirm`, `/payments/{id}/sync`, or `/payments/intent`. Per the source comment, these are the basket, the card steps of a payment (intent, confirm, sync), and second-factor enrolment. An armed administrator would be asked for a code first on the 2FA route.
- `roleReaching(operation)`: exported function. It takes anything with a `path` (`Pick<Operation, 'path'>`) and returns `'user'` if the path matches `SHOPPER_ROUTE`, otherwise `'admin'`.

## Relationships
- Imports the `Operation` type from `tests/support/spec-walk.ts`. Only the `path` field is used.
- The contract and integration suites listed as neighbors (`request-contract.test.ts`, `write-methods-shop.test.ts`, `write-methods.test.ts`, `malformed-ids.test.ts`) are the graph neighbors that depend on this file. They presumably call `roleReaching` to choose the role for each operation. That usage is not visible in this file.

## Notes
- Matching is by prefix on the spec path template, so path parameters appear literally as `{id}`.
- The regex has no trailing boundary. Any path that merely starts with `/cart` (for example `/cartography`) would also be treated as a shopper route.
- The file's comment says the suite builds the customer's basket. That setup is not done here.
