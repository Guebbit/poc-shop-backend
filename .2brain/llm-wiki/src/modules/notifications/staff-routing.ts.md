---
source: src/modules/notifications/staff-routing.ts
source_sha256: aa3d41dd45760fe43afeaf79d00a2851fededca31185670245b112c2e4524fca
context_sha256: 7cf3a94fc8bb0e081617cd1a8d6ba885705009044c063700ae8bc2dbed15589d
generated_at: 2026-12-14T13:10:08.041222+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/staff-routing.ts

## Purpose
Single place to audit "who is told" for the work notices every project ships with. For each core staff notice it declares the audience (permission sets), whether it is mailed, its severity, and where it links in the frontend. Modules that add their own notices keep their own tables and pass them in per call (`StaffNotice.route`, `StaffNotice.link`); this file lists none of them. Mail rule: `now` only where someone must act soon (money, a legal clock, security); everything else is inbox-only.

## Key elements
- `StaffRoute` (interface): `sets` (a list of `PermissionSetName`, or `'per-notice'` when the producer names them), `email` (`'now' | 'digest' | 'none'`), and `severity` (`NotificationSeverity`).
- `StaffLink` (interface): a frontend path `template` (no locale) plus its placeholder `parameters`.
- `StaffNoticeBody` (type): a `NotificationBody` whose code matches `<module>.staff.<name>`.
- `STAFF_ROUTES` (const): routing for the six core codes. It is typed `satisfies Record<CoreStaffCode, StaffRoute>`, so a missing code fails to compile.
  - `webhook-disabled`: `WebhookManagement` set, no email, warning.
  - `task-opened`: per-notice sets, email now, info.
  - `task-overdue`: per-notice sets, email now, warning.
  - `task-due-soon`: per-notice sets, email now, info.
  - `task-assigned`: per-notice sets, no email, info.
  - `outbox-dead`: empty set (administrators only), no email, error.
- `setsOfRoute(route, named)`: returns the route's sets, or the producer's `named` sets for a `per-notice` route. With none named, the result is empty, which means administrators only.
- `staffLinkOf(body)`: maps a notice body to a `StaffLink` with a switch over the codes.
  - `webhook-disabled` links to the webhook subscription page.
  - `task-opened`, `task-overdue` and `task-due-soon` go through `taskLink`.
  - `task-assigned` links to the task page.
  - `outbox-dead` is excluded by its type.
- `callerHoldsAnySet(caller, sets)`: true if the caller is `unrestricted` or holds any of the sets (via `holdsSet`).
- Internal: `PAGES` (link templates from `ownLinkRows('staffPages', { task, webhookSubscription })`) and `taskLink`. `taskLink` uses the opener-supplied `work` path when present, else the task page with `id`.

## Relationships
- `src/kernel/ability.ts`: provides `holdsSet`, used by `callerHoldsAnySet`.
- `src/infrastructure/http/frontend-link.ts`: provides `linkTemplate` and `ownLinkRows`, used to build `PAGES`.
- `src/infrastructure/config/shared-rules/frontend-links.ts`: the `staffPages` link rows are registered under this key.
- `src/modules/notifications/model.ts`: provides the `NotificationBody` and `NotificationCode` types.
- `src/types/auth-context.ts` and `src/types/index.ts`: provide `Caller` and `NotificationSeverity`.
- `src/modules/shop-tasks/staff-routing.ts`: the same pattern for another module's own notice table.
- `src/modules/notifications/services/inbox.ts`, `src/modules/notifications/services/subscribers.ts` and `src/modules/notifications/emails.ts` are neighbors that relate to this routing. The file content does not show how.
- Tests: `src/modules/notifications/tests/unit/staff-routing.test.ts` and `src/modules/notifications/tests/unit/presenter.test.ts`.

## Notes
- Contact-message tasks are an exception to the `task-opened` and `task-overdue` mail. `notifyTaskStaff` keeps them to the bell, and the main mailbox gets the mail instead.
- `outbox-dead` has no link here. The frontend maps it itself.
- `callerHoldsAnySet` checks permissions when it is called, so a member who lost the role stops seeing the notice. An empty `sets` list matches only unrestricted callers.
- The `digest` email class is part of the type, but no core route uses it.
