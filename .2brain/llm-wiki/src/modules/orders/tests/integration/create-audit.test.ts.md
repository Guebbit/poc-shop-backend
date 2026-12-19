---
source: src/modules/orders/tests/integration/create-audit.test.ts
source_sha256: c638334014f6c503b1bec5a84bd8dd40700ecf22572ea455c046b883b5aa5521
context_sha256: 2421d763bb7eb24944fc08ec9862b39801f5b250d3223b1047fcfda65aacaf3d
generated_at: 2026-12-19T11:47:36.756518+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/create-audit.test.ts

## Purpose
Integration tests verifying that creating an order writes an `order_created` audit event reflecting the real caller's role name. No code path may force `actorRole`/`actorRoleName` to a fixed value, even to make checkout purchases look like customer actions.

## Key elements
- **`jest.mock('@infrastructure/observability/audit', ...)`**: replaces the audit port entirely with `auditPortMock()` from `@tests/ports`. It is not spied on, because `jest.spyOn` can't redefine the non-configurable getter of a CommonJS namespace import. The file points to `cancel.test.ts` for the full reasoning.
- **`jest.mock('@infrastructure/observability/analytics', ...)`**: keeps the real module but stubs `emitAnalyticsEvent` with `jest.fn()`.
- **`setupTestDb()` and `beforeEach(seedStartingRates)`**: set up the test database and seed tax rates before each test. `afterEach` calls `jest.restoreAllMocks()`.
- **`contextAs(role, id = 'test-moderator')`**: builds a `CallerContext` with `caller: callerAs(role, id)`, `actorRoleName: role` and `analyticsConsent: false`.
- **Moderator test**: a moderator places an order for a separate buyer. The test expects `emitAuditEvent` to be called with `ORDER_CREATED`, `outcome: 'success'` and `actorRoleName: 'moderator'`.
- **Admin test**: the same flow with an admin caller. The test expects `actorRoleName: 'admin'`, so the event is not recorded as a customer.

## Relationships
- Calls the order service's `create` through the `orderService` export of `src/modules/orders/services/index.ts`, passing buyer id, buyer email, items and a `CallerContext`.
- Uses the `ordersAuditActions` export of `src/modules/orders/audit.ts` for the expected `ORDER_CREATED` action.
- Asserts on `emitAuditEvent` from `src/infrastructure/observability/audit.ts`. That module is mocked, and `observePort` wraps `emitAuditEvent` to give an assertable spy.
- Uses `createUser` (`src/modules/users/tests/factories.ts`), `createProduct` (`src/modules/products/tests/factories.ts`) and `seedStartingRates` (`src/modules/tax-rules/tests/factories.ts`) to set up data.
- Uses `setupTestDb` (`tests/support/setup-test-db.ts`), `observePort` and `auditPortMock` (`tests/support/ports.ts`) and `callerAs` (`tests/support/callers.ts`).
- Imports the `CallerContext` type from `@types` (`src/types/index.ts`, alongside `src/types/auth-context.ts`).

## Notes
- The buyer (created via `createUser`) is distinct from the acting caller. The audited role comes from the context passed in, not from the buyer.
- The default caller id in `contextAs` is `'test-moderator'`, even when the role passed is `'admin'`.
