---
source: src/modules/notifications/tests/unit/staff-routing.test.ts
source_sha256: 3b9cdf5210b55476346bbbe62b032409f423004924d0e8d63dd6adcf15b47832
context_sha256: 550104903069bfb73e558bc6c024e8a893bc15eb2caa4f68f16cca11c05e8a1d
generated_at: 2026-12-14T13:12:28.893820+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/unit/staff-routing.test.ts

## Purpose
Unit tests that audit the "who is told" routing table for staff notices that every project has. They check that every notice has a route and that each route names permission sets that exist. They also check that notices that mail have the wording to do it in every served language (`en`, `it`). Notices owned by other modules are audited beside those modules, not here.

## Key elements
- `PAGES`: alias for the shared staff screen paths (the `staffPages` entry of `FRONTEND_LINK_RULES`) that links are compared against.
- `BODIES`: one valid notice body for each of the six routed codes: `webhook-disabled`, `task-opened`, `task-overdue`, `task-due-soon`, `task-assigned` and `outbox-dead`. All use the `notifications.staff.*` prefix.
- `describe('STAFF_ROUTES')`:
  - The route keys must exactly equal the `BODIES` keys.
  - Every named permission set must exist in `PERMISSION_SETS`. A `'per-notice'` route is skipped because its producer's sets are checked where it emits.
  - Email policy: `task-opened` mails `'now'` and `webhook-disabled` is `'none'`. `task-due-soon` and `task-overdue` share the opener's sets and also mail `'now'`.
- `describe('staffLinkOf')`:
  - Task notices link to the task page (`PAGES.task`, `tasks/{id}`), or to the `work` screen if the opener named one.
  - `task-assigned` always keeps the task page.
  - `webhook-disabled` links to `PAGES.webhookSubscription` with the subscription id.
- `describe('staffNoticeEmail')`:
  - For each route that mails `'now'`, the subject, summary and link have no untranslated `notifications.staff-mail` keys. The `outbox-dead` notice is skipped, and the link matches `/{locale}/tasks/t1`.
  - A link handed in by the caller is used as given and URL-encoded (`orders/o%201`).
  - A contact task is named by its category, or by `tasks.task-category.none` when there is none.
  - Every `TaskKind` has a `tasks.task-kind.*` label in `en` and `it`.
- `describe('setsOfRoute')`:
  - A fixed route returns its own sets (`WebhookManagement`).
  - A per-notice route returns the sets passed in.
  - A per-notice route given no sets returns `[]`.
- `describe('callerHoldsAnySet')`:
  - An admin passes for any sets, including an empty list.
  - A member passes only if their role lists one of the sets. For example, `moderator` holds `UserBanning` but not `WebhookManagement`, and `manager` holds `WebhookManagement`.
  - An empty set list is for administrators alone.

## Relationships
- Under test, from `src/modules/notifications/staff-routing.ts`: `STAFF_ROUTES`, `staffLinkOf`, `setsOfRoute` and `callerHoldsAnySet`.
- Under test, from `src/modules/notifications/emails.ts`: `staffNoticeEmail`.
- `src/kernel/permissions.ts`: `PERMISSION_SETS` is the source of valid set names.
- `src/infrastructure/http/frontend-link.ts`: `FRONTEND_LINK_RULES` supplies the expected link templates (via `PAGES`).
- `src/infrastructure/i18n/index.ts`: `translator(locale)` resolves expected labels and detects untranslated keys.
- `src/types/index.ts`: `TaskKind` is iterated for label coverage.
- `tests/support/callers.ts`: `callerAs(role)` builds callers for the permission checks.

## Notes
- Adding a new `notifications.staff.*` route requires a matching entry in `BODIES`, because the first test compares the key sets.
- Missing translations are detected by checking that the output does not contain the raw `notifications.staff-mail` key.
