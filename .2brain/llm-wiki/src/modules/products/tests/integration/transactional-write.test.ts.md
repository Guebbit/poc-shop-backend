---
source: src/modules/products/tests/integration/transactional-write.test.ts
source_sha256: 881cd849818f72a6b322c9c79822d21805d58aaa7f9887a6d73c1e4e71e47dee
context_sha256: 63e1128c91309ff0e8e8cc1de7060b87fdd3bded75eac94b342a6433d4ff110f
generated_at: 2026-12-14T13:57:14.531797+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/transactional-write.test.ts

## Purpose
Integration test (real Mongo) verifying that a product write, its translation rows, and the event it announces via the transactional outbox commit together or not at all. The translation port is replaced by a test double whose `write` can be forced to fail, simulating a locales store dying mid-write. It references `docs/understand/outbox.md#what-it-guarantees`.

## Key elements
- `setupTestDb()` — sets up the test database for the suite.
- `write` (`jest.Mock`) — the translation port's `write`, reset in `beforeEach` and made to reject per test.
- `beforeEach` / `afterEach` — register a stub translation port (all methods are no-op or empty, and `plan` returns one planned `it` upsert), then unregister it with `registerTranslationPort(undefined)`.
- `rowsNamed(name)` — queries `outboxEventModel` for outbox rows with a given event name.
- `describe('productService.create is one transaction')`
  - When translation `write` fails, `create` rejects, and no product and no `product.created` outbox row exist.
  - On success, `write` is called once, one product exists, and one `product.created` row exists. Its `aggregateId` and `payload.productId` match the new product's `_id`.
- `describe('productService.create after its commit')` — if the post-commit `productRepository.findById` re-read fails, `create` still returns a success result, and the product is persisted.
- `describe('productService.updateById is one transaction')` — if the translation `write` fails, `updateById` rejects and the stored product keeps its old `price` and `active` values.

## Relationships
- `@kernel/translation` — `registerTranslationPort` installs the test double.
- `@kernel/outbox` — `outboxEventModel` is used to inspect outbox rows. `settleOutboxNudges` is awaited before asserting on a successful create.
- `../../services` — `productService` (`create`, `updateById`, `zodProductCreateSchema`) is the unit under test.
- `../../repository` — `productRepository` is used for `count({})` assertions. Its `findById` is spied on to simulate a failed re-read.
- `@modules/products/tests/factories` — `createProduct` seeds a product and `readProduct` reads it back for the update test.
- `@tests/setup-test-db` and `@tests/callers` — provide the DB setup and the caller contexts (`testCallerContext`, `callerContextAs('admin')`).
- `@infrastructure/http/response` (`ResponseSuccess`) and `../../model` (`ProductDocument`) — used only as types, to cast `create` results.

## Notes
- The re-read failure test calls `jest.restoreAllMocks()` at its end rather than in an `afterEach`. If an assertion fails first, the `findById` spy is not restored.
- The suite covers the failure and atomicity of `create` and `updateById`, but there is no outbox-event assertion for updates.
