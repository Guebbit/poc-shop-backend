---
source: tests/integration/staff-reads-shop.test.ts
source_sha256: ff0b62415048104c2563705a8fbb5b8c6c5e590fb4d9b48aa27720e9cb8f5f91
context_sha256: 596f48ed1bafa9c704c44134a5f899e55025f8b7b256e43a9e3dd47c2427dbd7
generated_at: 2026-12-14T15:50:53.274105+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/staff-reads-shop.test.ts

## Purpose
Integration tests for the shop-side "staff reads" audit trail. When staff open a customer's order, a return, or a visitor's message (task), an `admin.<resource>.viewed` audit entry is recorded. The affected customer can then see that consultation in their own data export. The core (users) cases live in `tests/integration/staff-reads.test.ts`.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `Entry`: the shape of an audit entry as the logger receives it (`action`, `actorUserId`, `targetType`, `targetId`, `subjectId`).
- `auditSpy`: a `jest.spyOn(auditLogger, 'log')` with a mocked implementation, installed in `beforeEach` and restored in `afterEach`. `afterEach` also runs `settleInlineExports()` and then `emptyFileSandbox` so no export files are left behind.
- `viewed()`: returns the spied entries (third argument of each `log` call) whose action matches `admin.<word>.viewed`.
- `waitForStoredRead(subjectId)`: polls `auditLogRepository.search` (up to 50 times, 20 ms apart, `UNSCOPED`, `AUDIT_SORT`) until a stored row exists for the subject. It throws if none appears.
- `shopWithOrder()`: creates a customer and an admin, a product at 20.00, and a processing order. It then uses `carryOrderTo(..., 'shipped')` to ship it through the real flow, and returns `{ customer, admin, orderId }`.
- Test groups:
  - `GET /orders/{id}`: staff opening an order is recorded as `admin.order.viewed`, with `targetType` `order`, `targetId` the order id, and `subjectId` the customer. The customer reading their own order and the admin listing orders are not recorded.
  - `GET /returns/{id}`: the customer opens a return via `POST /returns`. Reads by the customer are not recorded. Staff reads are recorded as `admin.return.viewed`, with `subjectId` the order's buyer.
  - `GET /tasks/{id}`: a visitor message created via `POST /tasks` produces `admin.task.viewed`, with the admin as `actorUserId` and `targetType` `task`. A system task (`createSystemTask`) records nothing.
  - Data export: after an admin reads an order, the customer's export (`requestAndDownloadExport`) has a `consultations.entries` list. It contains one entry with a timestamp, `targetType` `order`, the `targetId`, and `purpose: 'handling your order'`. The admin's id does not appear anywhere in `consultations`.

## Relationships
- `@infrastructure/adapters/logger` (`auditLogger`): spied on to capture the emitted audit entries.
- `@modules/audit-logs/repository` (`auditLogRepository`, `AUDIT_SORT`) and `@infrastructure/persistence/create-repository` (`UNSCOPED`): used to confirm the audit row was persisted before exporting.
- `tests/support/http` (`api`, `authenticateAs`) and `setup-test-db`: HTTP client, auth helpers, and DB setup.
- `@modules/{tasks,products,orders,delivery}/tests/factories`: create tasks, products and orders, and move an order to shipped.
- `@modules/account/services/export` (`settleInlineExports`) with `tests/support/account-export` and `tests/support/file-sandbox`: request and download the export, then wait for it and clean up its files.
- `@types`: supplies `OrderStatus`.

## Notes
- The audit write is not awaited by the request, so the export test must call `waitForStoredRead` first. The other tests assert on the spy instead of the stored rows.
- Each test calls `auditSpy.mockClear()` after setup so that only the request under test is asserted.
- The task test filters `viewed()` by `targetId` because other staff reads of the same action may have no target.
- A return holds no buyer, so the audit entry's `subjectId` is the order's buyer.
