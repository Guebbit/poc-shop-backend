---
source: src/modules/notifications/emails.ts
generated_at: 2026-12-15T06:18:14.983664+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/emails.ts

## Purpose
Builds the single email that a staff work notice can send: a short "what happened" summary plus a link to the screen where the notice is handled, written in the recipient's language. Only notices whose route says `email: 'now'` are mailed. The others appear in the bell only. Wording comes from dictionary paths derived from the notice code, so a module that adds notices ships its own copy alongside them.

## Key elements
- **`staffNoticeEmail(locale, body, link)`** is the only export. It returns an `EmailContent` for the `notifications.staff-notice` template.
  - The subject, meta title, title and summary come from translation keys. The `.staff.` segment of `body.code` is swapped for `.staff-mail.`, so `<module>.staff.<kind>` becomes `<module>.staff-mail.<kind>`. The keys used are `.subject`, `.meta-title`, `.title` and `.summary`.
  - `subject` and `summary` are interpolated with `body.params` plus any extra words from `wordsOf`.
  - `link` is built with `frontendLink(template, locale, parameters)` from the supplied `StaffLink`. `linkLabel` is the shared key `notifications.staff-mail.open`.
  - `data` also carries `locale`.
- **`wordsOf(t, body)`** (internal) adds a `what` word for four task codes: `task-opened`, `task-overdue`, `task-due-soon` and `task-assigned`. Any other code adds nothing.
- **`taskWhat(t, parameters)`** (internal) names the task by its kind, using `tasks.task-kind.<kind>`. For `contact` tasks it appends the category as `kind · category`. It uses `tasks.task-category.<category>`, or `tasks.task-category.none` when no category is set.

## Relationships
- **`./staff-routing`**: supplies the `StaffNoticeBody` and `StaffLink` types. The routing decides which notices get email. This file only formats them.
- **`@infrastructure/adapters/mailer`**: defines the `EmailContent` shape this file returns. The template name is `notifications.staff-notice`.
- **`@infrastructure/i18n`**: provides `translator(locale)`, used for all wording.
- **`@infrastructure/http/frontend-link`**: provides `frontendLink`, which builds the localized URL to the target screen.
- **Neighbors not imported here**: `index.ts`, the staff-routing tests and the mailer-template test sit next to this file in the graph. Nothing in this file shows how they use it.

## Notes
- Task mails use only closed codes (kind and category), so no visitor-typed text reaches the email.
- A missing contact category falls back to an "uncategorised" label so the mail does not look broken.
- The caller supplies the `StaffLink`. This file does not decide where a notice points.
- Any new notice code needs matching `staff-mail` dictionary entries for `subject`, `meta-title`, `title` and `summary`.
