---
source: src/modules/orders/tests/contract/purchase-holds.contract.test.ts
source_sha256: 6582d1db50e789076cbb4bfa3192ebe7d70f943090ace2e255299c5fea03611a
context_sha256: b0a5ddd5636050164fa58b5df766af5edd95d602e972808c99bb795406d29117
generated_at: 2026-12-14T13:28:31.397819+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/contract/purchase-holds.contract.test.ts

## Purpose
HTTP contract tests for the purchase-hold endpoints: the staff list, place and lift. They also cover the one thing a buyer sees of a hold, a `purchaseHold` field on `GET /account` and on the sign-in response. The `orders` module adds that field through the account socket, and `account` doesn't know about it.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `DAY`: one day in milliseconds, used to build `until` dates.
- `describe('POST /purchase-holds/{userId}/place and /lift')`:
  - Placing a hold returns 200 with `userId`, `email` and `hold` (`reason: 'staff'`, `note`, `until`).
  - The buyer sees `purchaseHold` on the sign-in answer and on `/account`. The serialized account never contains `setBy`.
  - Lifting removes `hold` from the response and `purchaseHold` from the sign-in account.
  - Lifting when nothing is set returns 409 `ORDER_PURCHASE_HOLD_NOT_SET`.
  - Placing an identical repeat returns 409 `ORDER_PURCHASE_HOLD_ALREADY_SET`.
  - An unknown user id returns 404.
- `describe('GET /purchase-holds')`:
  - `?review=true` lists only flagged accounts with their identity, and `meta.totalItems` is 1.
  - `?review=false` returns 422.
- `describe('who may use the purchase-hold doors')`:
  - `support` can read the list but gets 403 on place and lift.
  - `moderator` can place a hold.
  - A parameterized `it.each` test checks that a moderator gets 403 `ROLE_MANAGEMENT_REQUIRED` on both writes against an administrator. It runs with the id as stored and in upper case. The stored hold is checked as unchanged afterwards.

## Relationships
- `src/modules/orders/repository.ts` (`purchaseHoldRepository`): used to read the stored hold directly, to confirm a forbidden write left it unchanged.
- `src/modules/orders/tests/factories.ts` (`createPurchaseHold`): seeds holds, either staff holds with `until` and `setAt` or flagged ones with `flaggedAt`.
- `src/modules/users/tests/factories.ts` (`createUser`, `PLAIN_PASSWORD`): creates buyers and admins with a known password for sign-in.
- `tests/support/http.ts` (`api`, `authenticateAs`, `authenticateAsRole`, `loginCompleting`): the HTTP client, the auth helpers and the bearer-transport sign-in.
- `tests/support/contract.ts`: imported for its side effect only, and it applies the API contract to these requests.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.

## Notes
- The upper-case id case asserts that the spelled id differs from the original, because an id with no letters would pass unchanged and prove nothing. The case checks that the moderator restriction still applies when the id is typed in different letter case.
- The sign-in token is read from `body.token ?? body.sessionToken`.
