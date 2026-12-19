---
source: src/modules/shop-tasks/services/digest.ts
generated_at: 2026-12-19T12:10:00.894850+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/services/digest.ts

## Purpose
Builds the daily and weekly staff digest. Each summary row is a count of pending work, read from the module that owns that work. The row is written through `notifications` for every staff member whose role handles it. Zero counts remove the row, and counts that fell are updated quietly. Counts that appeared or grew become unread again and are pushed. Where the route's email mode is `digest`, they are also mailed, once per person per run. Re-running is idempotent.

## Key elements
- `DigestRun`: `'daily' | 'weekly'`, which run owns a summary.
- `DigestResult`: `{ written, cleared, mailed }`, counts returned for the job's log line. `written` counts recipients written to, not distinct rows.
- `SUMMARIES` (internal): table of summary rows, each with a `SummaryCode`, its run and a count extractor. Ten rows are daily: transfers due, unshipped, returns undecided / awaiting goods / proof-goods late, delivery holds open, awaiting tracking, undelivered, stale refunds and low stock. One is weekly: late preorders.
- `readFigures(now)` (internal): reads every figure once per run, in parallel, using thresholds from `shopTasksConfig()`.
- `writeSummary(...)` (internal): looks up recipients for the row's route sets and calls `notificationsService.writeSummary` for each. It collects lines for mailing when the route's email mode is `digest` and the outcome isn't `'unchanged'`.
- `runStaffDigest(run, now = new Date())`: the entry point. It reads the figures and processes the summaries of the given run, clearing zero counts and writing the rest. It then queues one digest mail per recipient who has lines.

## Relationships
- **orders, returns, delivery**: `ordersDigest`, `returnsDigest` and `deliveryDigest` supply the counts. `WITHDRAWAL_SEND_BACK_DAYS` from orders feeds the return overdue threshold.
- **payments**: the stale-refund count comes from `paymentService.listAttention` with a page size of 1, using the pagination total.
- **inventory**: the low-stock count comes from `inventoryService.listLevels({ lowOnly: true, … })` with a page size of 1, using the pagination total.
- **notifications**: `staffRecipients`, `writeSummary` and `clearSummary` handle recipients and the rows themselves.
- **`@infrastructure/adapters/mailer`**: `enqueueEmail` queues the digest mail.
- **`@kernel/access/tenant`**: `DEPLOYMENT_TENANT_ID` scopes recipients and rows.
- **`../config`**: `shopTasksConfig()` provides the `NODE_STAFF_*` and `NODE_DELIVERY_UNDELIVERED_REMINDER_DAYS` thresholds.
- **Siblings** (`../emails`, `../staff-routing`): `staffDigestEmail` builds the mail. `SHOP_STAFF_ROUTES` gives each summary's sets, severity and email mode. `SUMMARY_PAGES` gives its `work` link.
- Imports `StaffContact` (type only) from `@modules/users`.

## Notes
- Other modules are reached only through their barrels (`@modules/*`), not their internals.
- Figures are read for every run, daily or weekly, but only the summaries of the requested run are processed.
- Mail is fire-and-forget (`void enqueueEmail(...)`). Failures are logged by the queue and never raised, since the rows are the notice.
- A person's mail is built from `contact.locale`. All of their appeared or grown lines go into a single mail.
- `result.mailed` increments per queued mail, whether or not the queue later succeeds.
- `now` is injectable for tests.
- The module header points to the staff-digest section of the shop-tasks module docs.
