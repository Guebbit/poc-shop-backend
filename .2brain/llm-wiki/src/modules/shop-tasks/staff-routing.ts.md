---
source: src/modules/shop-tasks/staff-routing.ts
source_sha256: c91f2ae290981b04f9ba56b37b98abe149f1fe7a2b417e90807f86158f74201b
context_sha256: 2d22df4d9ca5b803bdde5f2b3fb82f9e2883614b7534bff45bb64ef0e5518612
generated_at: 2026-12-14T14:11:50.685370+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/staff-routing.ts

## Purpose
Declares who is notified about shop work notices, whether each is worth an email, and where each notice links in the admin frontend. The routing is plain data passed to `notificationsService.notifyStaff` on each call. The `notifications` module keeps no table of it.

## Key elements
- `PAGES`: the module's `staffPages` link rows from `frontend-links.yaml`, built with `ownLinkRows` and `linkTemplate`. Rows include `return`, `order`, `inventory`, `salesPayments`, `heldAccounts` and one page per summary row. They are checked at boot, so a missing row stops the module instead of failing when a mail is sent.
- `SHOP_STAFF_ROUTES`: a `shop-tasks.staff.*` code to `{ sets, email, severity }` map. It uses `as const satisfies Record<ShopStaffCode, StaffRoute>`, so a code without routing does not compile.
  - `sets` lists the permission sets whose holders are notified, for example `PurchaseHoldManagement`, `ReturnManagement`, `ReturnReceiving`, `DeliveryManagement` and `PaymentRefunding`. `outcome-unknown` uses `'per-notice'` instead, so the set is chosen per notice.
  - `email` is `now`, `digest` or `none`.
    - `now`: `purchase-hold-placed` and `outcome-unknown`.
    - `digest`: the overdue summary codes.
    - `none`: `return-requested`, `transfers-due`, `low-stock` and `awaiting-tracking`.
  - `severity` is a `NotificationSeverity` (`info`, `warning` or `error`). `outcome-unknown` is the only `error`.
- `SUMMARY_PAGES`: maps the 11 summary codes (counts the daily digest rewrites) to their `PAGES` template.
- `SummaryCode`: the type `keyof typeof SUMMARY_PAGES`.
- `summaryLinkOf(code)`: returns a `StaffLink` of `{ template, parameters: {} }` pointing at the page that lists what the summary row counts.

## Relationships
- **`src/modules/notifications/index.ts`, `src/modules/notifications/model.ts`**: supply the `NotificationCode`, `StaffRoute` and `StaffLink` types. The routes are the data handed to its `notifyStaff`.
- **`src/modules/notifications/staff-routing.ts`**: the notifications module's own routing, separate from this file.
- **`src/infrastructure/http/frontend-link.ts`**: provides `ownLinkRows` and `linkTemplate`, which build `PAGES`. The rows come from `src/infrastructure/config/shared-rules/frontend-links.ts`, the shared-rules `frontend-links` config.
- **`src/types/index.ts`**: provides `NotificationSeverity`.
- **Shop-tasks services and emails** (`src/modules/shop-tasks/services/digest.ts`, `notices.ts`, `outcome-unknown.ts`, `tasks.ts`, and `src/modules/shop-tasks/emails.ts`): neighbors in the dependency graph. By the doc comments, the digest rewrites the summary counts and `outcome-unknown` handles unresolved refund, ship and stock operations. The file does not show which of them import which exports.
- **`src/modules/shop-tasks/tests/unit/staff-routing.test.ts`**: the unit test for this file.

## Notes
- The mail rule follows the one `notifications` states. `now` is only for notices where someone must act soon, `digest` mails an overdue count once per run, and `none` is the bell alone.
- Of the 11 summary codes, the overdue ones use `digest` and the normal-course counts use `none`.
- `PAGES` has `return`, `order`, `inventory` and `salesPayments` rows with no entry in `SUMMARY_PAGES`. `return-requested`, `purchase-hold-placed` and `outcome-unknown` are likewise not summary rows.
