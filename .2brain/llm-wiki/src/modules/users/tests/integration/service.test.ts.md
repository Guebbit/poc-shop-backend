---
source: src/modules/users/tests/integration/service.test.ts
source_sha256: 74f78aa31d93db2e23956f467451c7d4f443aa3fea58fb6e308519a8c75aa613
context_sha256: 559e8f61f477e5d0f64fc934755427b0be51ed80dca130553891c78675c3e31b
generated_at: 2026-12-14T14:46:38.128138+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/integration/service.test.ts

## Purpose
Integration tests for `userService`, covering search/filtering, `getById`, and the admin create/update/delete flows. They run against the in-memory Mongo that `setupTestDb()` wires up, with the audit port, analytics emitter and image store mocked.

## Key elements
- **`expectCreated(...args)`**: helper that awaits `userService.create`, asserts `result.success`, and returns the `UserDocument`. Used by every create case except the breach one.
- **`seedActiveAndDeleted()`**: seeds three users whose `active` and `deletedAt` facts disagree (enabled, disabled, active-but-deleted). It backs the three `active` filter tests.
- **`describe('userService.search')`**: covers default pagination, filters by text, email (case-insensitive partial match), username and `active`, pagination, and empty-collection meta. It also checks that `presentAccount` decrypts `phone` on a `.lean()` search item.
- **`describe('userService.getById')`**: returns a real Mongoose document for an existing id, and `undefined` for an unknown or missing id.
- **`describe('userService.create')`**: covers creation as `admin`, with these cases:
  - a failed post-commit image hand-off still answers success and logs `'Post-commit step failed: image enqueue.'`;
  - no terms acceptance is recorded for admin-created users;
  - a named role is granted as a membership, checked via `accessService.rolesOf(..., DEPLOYMENT_TENANT_ID)`;
  - a moderator can create a plain customer who holds no role.
- **Module mocks**:
  - `@infrastructure/observability/audit` is replaced by `auditPortMock()` from `@tests/ports`.
  - `@infrastructure/observability/analytics` keeps the real exports but swaps in a mock for `emitAnalyticsEvent`.
  - `@infrastructure/adapters/image-store` keeps the real exports (including `applyImageWriteback`) and stubs `imageStore.remove`.

## Relationships
- **`src/infrastructure/observability/audit.ts` and `src/infrastructure/observability/analytics/index.ts`**: mocked so `observePort` can clear and hand out the mock functions. They are paired with `usersAuditActions` (`src/modules/users/audit.ts`) and `usersAnalyticsEvents` (`src/modules/users/analytics.ts`) for asserting emitted audit and analytics events.
- **`src/infrastructure/adapters/logger.ts`**: the logger's `error` method is spied on to verify the post-commit image-failure log.
- **`src/infrastructure/http/response.ts`**: provides the `ResponseSuccess`/`ResponseReject` types used to unwrap `create` results.
- **`src/kernel/permissions.ts`**: `systemCallerContext` is imported; the visible tests use `callerContextAs('admin')`.
- **`src/kernel/events.ts` and `src/kernel/outbox.ts`**: imports for domain-event wiring (`markDomainEventsWired`, `onDomainEvent`, `resetDomainEvents`) and outbox relay (`outboxEventModel`, `relayOutbox`, `settleOutboxNudges`), alongside the `USER_SETUP_REQUESTED` event. The visible portion doesn't show their use.
- **`src/kernel/registry.ts` and `src/modules/users/erasure-registry.ts`**: `personalDataErasers`, `setPersonalDataErasers` and the `PersonalDataSubject` type, presumably for erasure and delete cases.
- **`src/modules/access/index.ts`, `src/modules/access/services/index.ts`, `src/modules/access/tests/factories.ts`**: `accessService` is used to verify role membership. `seedMembership` is imported to seed memberships. `src/kernel/access/tenant.ts` supplies `DEPLOYMENT_TENANT_ID`.

## Notes
- The `jest.mock` for the audit and analytics ports must provide a plain mock function, because the real exports are non-configurable and `observePort` could not otherwise clear or hand them out.
- `search()` uses the lean path, so `presentAccount` receives a plain object rather than a hydrated document.
- The `active` filter is independent of soft deletion: `active: true` includes a deleted-but-active account.
- Create tests use `callerContextAs('admin')` rather than an anonymous context, because a real route guard would already have enforced `create:User`.
