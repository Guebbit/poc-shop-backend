---
source: src/modules/shop-tasks/tests/integration/staff-notices.test.ts
source_sha256: fd911ab5633bc26cbe941a83737b654ea3cbe23ef4c397c2e5c52d80363ee110
context_sha256: 93e19cf157edbfefed206a6ff415a3cb80129adc451abb6a9712f2493892ea91
generated_at: 2026-12-14T14:12:39.294122+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/integration/staff-notices.test.ts

## Purpose
Integration test for the shop-tasks module's staff notices. It registers the real enabled modules, emits shop domain events, and checks what ends up in each staff member's notification bell and in the mail queue. It covers who is notified (role sets, unrestricted roles, only accounts able to act), idempotency on redelivery, and how mail follows the route's class. The notifications engine's own rules are tested elsewhere, in `notifications`' staff test.

## Key elements
- `jest.mock('@infrastructure/adapters/mailer')`: replaces `enqueueEmail` so tests assert on the queue rather than the email copy. `mockEnqueueEmail` is the typed handle for it.
- `setupTestDb()` and a `beforeEach`/`afterEach`: reset the mail mock, call `resetDomainEvents()`, then `registerModules(enabledModules)`.
- `staff(role, email, locale)`: creates a user with the given role and an authenticator app enabled, so the account can act.
- `readerAs(role, userId)`: builds a caller in `DEPLOYMENT_TENANT_ID` via `asRole` and `callerInScope(..., 'tenant')`.
- `bellOf(role, userId)`: returns the member's visible notifications from `notificationsService.listVisible`.
- `holdPlaced(...)` and `returnRequested(...)`: build `ORDER_PURCHASE_HOLD_PLACED` and `RETURN_REQUESTED` payloads.
- `noticeMails()`: filters enqueued mail to the `notifications.staff-notice` template.
- `describe('a purchase hold placed')`:
  - Moderator and admin get a `shop-tasks.staff.purchase-hold-placed` notice (audience `staff`, severity `warning`). The manager and the buyer get none.
  - Unarmed (no authenticator) and banned (`active: false`) accounts get neither notices nor mail.
  - Each recipient gets one mail in their own locale, with a link containing `/it/sales/held-accounts` for the Italian user, and without the buyer's address.
  - Redelivering the same event yields one row and one mail per recipient.
  - A later hold on the same buyer with a different `until` counts as a new notice.
- `describe('a return requested')`:
  - Support gets a `shop-tasks.staff.return-requested` notice, with bell only (no mail) and once per request. Warehouse gets none.
  - A `withdrawal` reason produces no notice.

## Relationships
- Registers `enabledModules` from `src/modules.ts` through `registerModules` in `@kernel/registry`, and fires events with `emitDomainEvent` from `@kernel/events`.
- Uses event constants from `@modules/orders` (`ORDER_PURCHASE_HOLD_PLACED`) and `@modules/returns` (`RETURN_REQUESTED`), plus the `ReturnReason` type from `@types`.
- Reads results through `notificationsService` in `@modules/notifications`, and `countNotifications` from the notifications test factories.
- Mocks `enqueueEmail` in `@infrastructure/adapters/mailer`.
- Uses `createUser` from the users test factories, `asRole` from `tests/support/callers`, and `setupTestDb` from `tests/support/setup-test-db`.
- Uses `DEPLOYMENT_TENANT_ID` (`@kernel/access/tenant`) and `callerInScope` (`@kernel/permissions`) to build tenant-scoped callers.

## Notes
- The "skips an account that cannot act" test calls `countNotifications()` twice in a row with identical assertions, which looks redundant.
- Mail goes through the mocked queue, so the real mailer is never exercised.
