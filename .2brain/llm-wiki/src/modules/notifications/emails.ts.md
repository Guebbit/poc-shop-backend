---
source: src/modules/notifications/emails.ts
generated_at: 2026-12-14T13:07:35.836966+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/emails.ts

## Purpose
Builds the single email a staff work notice can send: a short "what happened" summary plus a link to the screen where the notice is handled, written in the recipient's language. Only notices whose route says `email: 'now'` are mailed; the rest appear in the bell only. The wording comes from the notice code's own dictionary path, so any module that adds notices ships its copy next to them.

## Key elements
- `staffNoticeEmail(locale, body, link)` (exported): returns an `EmailContent` for the `notifications.staff-notice` template.
  - `subject`, `summary`: translated and interpolated with the notice params plus any extra words.
  - `pageMetaTitle`, `title`: translated without interpolation.
  - `link`: built with `frontendLink(template, locale, parameters)` from the supplied `StaffLink`.
  - `linkLabel`: always `notifications.staff-mail.open`.
  - `locale`: passed through in `data`.
- `wordsOf(t, body)` (internal): supplies the extra interpolation word `what` for the task codes `task-opened`, `task-overdue`, `task-due-soon` and `task-assigned` (all under `notifications.staff.`). It returns `{}` for every other code.
- `taskWhat(t, parameters)` (internal): names a task by its kind (`tasks.task-kind.<kind>`). For `contact` tasks it appends ` · ` and the category (`tasks.task-category.<category>`), or `tasks.task-category.none` when no category is set.

## Relationships
- `src/modules/notifications/staff-routing.ts`: provides the `StaffNoticeBody` and `StaffLink` types. The routing decides which notices get emailed, and this file only formats them.
- `src/infrastructure/adapters/mailer.ts`: provides the `EmailContent` type that is returned.
- `src/infrastructure/i18n/index.ts`: provides `translator(locale)`.
- `src/infrastructure/http/frontend-link.ts`: provides `frontendLink`, which builds the localized URL.
- The neighbor list also includes `src/modules/notifications/services/staff.ts`, `src/modules/notifications/index.ts`, `src/infrastructure/i18n/context.ts`, the two `staff-routing` unit tests and `mailer-templates-shop.test.ts`. This file's content doesn't show how they interact with it, and it doesn't import `i18n/context.ts`.

## Notes
- The wording key is derived by replacing `.staff.` with `.staff-mail.` in `body.code`, so every mailed notice code needs matching `subject`, `meta-title`, `title` and `summary` entries under `<module>.staff-mail.<kind>`.
- Task kind and category are closed codes, so the mail never contains text the visitor typed.
- The link target (`template` and `parameters`) is chosen by whoever creates the notice, not by this file.
