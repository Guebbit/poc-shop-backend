---
source: src/modules/shop-tasks/services/digest.ts
source_sha256: 04c5fde5ffa86fced5803a9f97bb490c23a8845ec740255111d71c722924ab97
context_sha256: d75c43767f90416fa864edae6af53dde3bf6248043e1e212831ae44fd38d6dae
generated_at: 2026-12-14T14:10:22.705769+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/services/digest.ts

## Purpose
Builds the daily and weekly staff digest. It reads counts of pending work from the modules that own them (orders, returns, delivery, payments, inventory), then writes one summary notification row per count for every staff member whose role handles that work. Rows with a zero count are removed. Rows that appeared or grew are unread again, pushed, and, if the route says `digest`, mailed once per person per run. The run is idempotent.

## Key elements
- `DigestRun`: `'daily' | 'weekly'`. It selects which summaries a run owns.
- `DigestResult`: `{ written, cleared, mailed }` counters, used for the job's log line.
- `SUMMARIES` (internal): the table of summary rows, each with a `code`, a `run`, and a `count(figures)` accessor.
  - Ten rows are daily: transfers due, unshipped, returns undecided, returns awaiting goods, returns proof-goods late, delivery holds open, awaiting tracking, undelivered, stale refunds, and low stock.
  - One row is weekly: `preorders-late`.
- `readFigures(now)` (internal): reads every figure once per run, in parallel. Thresholds come from `shopTasksConfig()`.
  - Stale refunds are the `PaymentAttentionKind.stale_refund` items from `paymentService.listAttention()`.
  - The low-stock count is the `meta.totalItems` of a `listLevels({ lowOnly: true, page: 1, pageSize: 1 })` query.
  - The send-back overdue threshold is `WITHDRAWAL_SEND_BACK_DAYS + NODE_STAFF_RETURN_TRANSIT_DAYS`.
- `writeSummary(...)` (internal): for one summary, looks up recipients with `notificationsService.staffRecipients` and writes a row per recipient with `notificationsService.writeSummary`. For `digest` routes whose outcome is not `'unchanged'`, it adds a line to that person's mail batch. It returns the recipient count.
- `runStaffDigest(run, now = new Date())` (exported): the entry point.
  - It reads the figures, then clears zero-count rows with `clearSummary` and writes the rest.
  - It then queues one `staffDigestEmail` per person via `enqueueEmail`.

## Relationships
- `@modules/orders`, `returns`, `delivery`, `payments`, `inventory`: barrel imports. They supply the digest figures, and orders also supplies `WITHDRAWAL_SEND_BACK_DAYS`.
- `@modules/notifications`: stores and clears the summary rows and resolves staff recipients by route sets.
- `@infrastructure/adapters/mailer`: `enqueueEmail` queues the digest mails.
- `@kernel/access/tenant`: `DEPLOYMENT_TENANT_ID` is the tenant for recipient lookup and for the rows.
- `../config` (`src/modules/shop-tasks/config.ts`): `shopTasksConfig()` supplies the thresholds.
- `../staff-routing`: provides `SHOP_STAFF_ROUTES` (sets, severity, email mode) and `SUMMARY_PAGES` (the work link stored in each row's params).
- `../emails`: provides `staffDigestEmail`.
- `@modules/users`: type-only import of `StaffContact`.

## Notes
- The row's `dedupeKey` is its summary `code`.
- Mail is fire-and-forget (`void enqueueEmail`). The queue logs its own failures, and the notification rows are the authoritative notice.
- `result.written` counts recipients written across all summaries, not distinct rows. `result.cleared` counts summaries cleared, whether or not a row existed.
- `result.mailed` counts mails queued, one per person.
- The `now` parameter exists so tests can control the time.
