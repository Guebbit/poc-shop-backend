---
source: src/modules/products/tests/integration/service.test.ts
source_sha256: 49114012bcf015e82bf32d0c63b535bec5bca0935656c465beac81b63e27cbda
context_sha256: 3dbc8db00fa6f5e6b1e571f06a4f113f47b641b358ba47f39b1c50f4c1f1deaf
generated_at: 2026-12-14T13:57:01.396364+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/service.test.ts

## Purpose
Integration tests for `productService` against a real test database. They cover input validation, the caller-scoped visibility rules of `search` and `getById`, and the create, update and remove flows. The flows' side effects on the image store are also covered. For hard delete, the tests also cover the effect on carts holding the product.

## Key elements
- `fakeTranslationPort(overrides)`: builds a `TranslationPort` whose methods are jest mocks. It lets tests show that the hard-delete cascade calls the port (`removeAll`) without a real translations collection.
- `jest.mock('@infrastructure/adapters/image-store')`: keeps the real `applyImageWriteback` and replaces `imageStore.remove` with a mock. Tests assert on the stored-image handle (`imageUrl`), not on filesystem paths.
- `setupTestDb()`: sets up the test database.
- `afterEach(resetDomainEvents)`: clears global event subscriptions between tests.
- `GUEST` (undefined), `LOGGED` (customer) and `ADMIN` (admin) callers, plus an inline warehouse caller. `titlesOf` extracts titles from result lists.
- `describe('productService.search')`:
  - Visibility: guests and signed-in non-admins see only active products. Admin and warehouse callers also see inactive ones.
  - Text filter on title and description.
  - `priceMin` and `priceMax` filters.
  - Pagination (`meta.totalPages`, `meta.totalItems`) and the empty-collection case.
  - Soft-deleted products are excluded for non-admins.
  - A batch `id` filter silently omits soft-deleted or missing ids.
- `describe('productService.getById')`:
  - A guest gets a published product back as a plain wire-shape object, with no `save` method.
  - Unpublished products return a null result for guests and non-admin users, and are visible to admins.
  - `undefined` is returned when no id is given.
- `describe('productService.updateById')`: the visible cases update title, price and description, and toggle `active`. It runs with `testCallerContext`. More cases follow in the file but are not shown here.

## Relationships
- Calls `productService` from `modules/products/services` and reads the repository from `../../repository`. Types come from `../../model` (`ProductDocument`), `@types` (`Caller`) and `infrastructure/http/response` (`ResponseReject`).
- Builds fixtures with `createProduct` (`products/tests/factories`) and `createUser` (`users/tests/factories`).
- Uses `callerAs` and `testCallerContext` from `tests/support/callers`, `setupTestDb` from `tests/support/setup-test-db`, and `registerCheckoutModules` from `tests/support/checkout-modules`.
- Uses `resetDomainEvents` from `kernel/events`, `settleOutboxNudges` from `kernel/outbox`, and `registerTranslationPort` and `TranslationPort` from `kernel/translation`.
- Uses `UNSCOPED` from `infrastructure/persistence/create-repository` to search without a caller scope.

## Notes
- `productService.callerScope(caller)` takes a caller object, not a boolean. `GUEST` and `LOGGED` differ only by identity, so a rule that starts treating them differently fails a test.
- Assertions compare titles rather than counts, so a failure shows which visibility rule moved.
- Domain event subscriptions are global, so the `afterEach` reset is needed to stop handlers leaking between tests.
