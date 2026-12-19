---
source: src/modules/shop-tasks/staff-routing.ts
generated_at: 2026-12-19T12:10:41.132300+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/staff-routing.ts

## Purpose
Declares, as data, who is told about the work notices that only a shop sends: which permission sets receive each notice, whether it is worth an email, and which admin page it points to. The routing is passed to `notificationsService.notifyStaff` with each call. The `notifications` module keeps no table of it.

## Key elements
- `PAGES`: the module's `staffPages` link rows from `frontend-links.yaml`, loaded with `ownLinkRows` and `linkTemplate`. It covers `return`, `order`, `inventory`, `salesPayments`, `heldAccounts`, `taxRules` and the pages for each summary row. A missing row stops the module at boot.
- `SHOP_STAFF_ROUTES`: a map from every `shop-tasks.staff.*` code to its routing. Each entry has `sets` (permission sets), `email` and `severity`. It uses `as const satisfies Record<ShopStaffCode, StaffRoute>`, so a code missing from the map does not compile.
  - Direct notices:
    - `purchase-hold-placed`: `PurchaseHoldManagement`, mail `now`, warning.
    - `return-requested`: `ReturnManagement`, mail `none`, info.
    - `outcome-unknown`: `sets: 'per-notice'`, mail `now`, error.
  - The eleven summary codes (`transfers-due` through `stale-refunds`): each has one permission set. Mail is `digest` for the overdue ones (`preorders-late`, `delivery-holds-open`, `returns-awaiting-goods`, `returns-proof-goods-late`, `returns-undecided`, `unshipped`, `undelivered`, `stale-refunds`). It is `none` for `transfers-due`, `low-stock` and `awaiting-tracking`.
- `SUMMARY_PAGES`: maps each summary code to its `PAGES` template.
- `SummaryCode`: the type `keyof typeof SUMMARY_PAGES`.
- `summaryLinkOf(code)`: returns a `StaffLink` with the summary's template and empty `parameters`.

## Relationships
- **`src/modules/notifications/index.ts`** and **`src/modules/notifications/model.ts`**: supply the `NotificationCode`, `StaffRoute` and `StaffLink` types. The `email` values follow the mail rule stated there.
- **`src/modules/notifications/staff-routing.ts`**: the notifications module's counterpart for staff routing. This file is the shop-specific half.
- **`src/infrastructure/http/frontend-link.ts`** and **`src/infrastructure/config/shared-rules/frontend-links.ts`**: `ownLinkRows` and `linkTemplate` read the `staffPages` rows.
- **`src/types/index.ts`**: supplies `NotificationSeverity` (imported from `@types`).
- **`src/modules/shop-tasks/emails.ts`** and **`services/digest.ts`**, **`services/notices.ts`**, **`services/outcome-unknown.ts`**, **`services/tasks.ts`**: neighbors in the dependency graph. The file describes the digest as the thing that rewrites the summary counts, and `outcome-unknown` as the notice whose `sets` are `'per-notice'`. The file does not show how the others use it.
- **`src/modules/shop-tasks/tests/unit/staff-routing.test.ts`**: unit tests for this file.

## Notes
- Mail levels: `now` is only for notices someone must act on soon. `digest` mails an overdue count once per run. `none` means the bell only.
- `outcome-unknown` is the only route whose `sets` is not a fixed array. It is `'per-notice'`, so the permission sets are decided elsewhere.
- Code comments say `returns-proof-goods-late` excludes goodwill returns (`other`), which have no deadline.
