---
source: src/modules/orders/tests/contract/account-abilities.contract.test.ts
source_sha256: 49a905e982086062f4ef3a9b0b6c498ea2d5cbfe15779d499c65b9303e174305
context_sha256: 9b402de1c039e647f20747f3a8db7445b6e3cb5632806c74abcde2699532ad79
generated_at: 2026-12-14T13:27:27.767399+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/contract/account-abilities.contract.test.ts

## Purpose
Contract test for `GET /account` that checks the `read:Order` rule the server sends to a signed-in customer. The test rebuilds the ability the way a browser would. It then checks that the ability grants the caller's own orders and nobody else's. The test lives in the `orders` module because the rule belongs to `orders`. The generic round trip of `/account` is covered by the `account` module.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `describe('GET /account abilities')` with one test, "carries a signed-in customer's own order rule, and only their own rows":
  - Calls `authenticateAs('user')` to get `{ user, bearer }`.
  - Sends `GET /account` with the `Authorization` header and expects a 200.
  - Reads `abilities.tenantId` and `abilities.tenant` (packed rules) from the response body.
  - Rebuilds the ability with `createMongoAbility(unpackRules(tenant))`.
  - Asserts that `read` is allowed on `subject('Order', { userId: user.id, deletedAt: null, tenantId })`.
  - Asserts that `read` is denied on an Order with `userId: 'somebody-else'`.

## Relationships
- `@tests/contract` is imported for its side effects only. It is presumably `tests/support/contract.ts`.
- `@tests/http` provides `api()` (the request helper) and `authenticateAs()` (creates a user and a bearer token). This matches `tests/support/http.ts` and probably `tests/support/api.ts`.
- `@tests/setup-test-db` provides `setupTestDb()`, which matches `tests/support/setup-test-db.ts`.
- `@casl/ability` and `@casl/ability/extra` supply `createMongoAbility`, `subject` and `unpackRules`.

## Notes
- The `unpackRules` and `createMongoAbility` calls cast to `never`, which sidesteps the typings for the packed rules.
- The positive check includes `deletedAt: null`, while the negative one does not.
