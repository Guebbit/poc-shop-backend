---
source: src/modules/notifications/emails.ts
source_sha256: e150fdec96255b06f923dcdc60715824a2e5ea2607d317bf55929b4e2f25bb67
context_sha256: e5f10939d08f16dcd8f8fffa1d7b07fe2eb53c03485135a0df9a6b221b22fd59
generated_at: 2026-12-19T11:37:34.631039+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/emails.ts

## Purpose
Builds the single email that a staff work notice can send: a short "what happened" summary plus a link to the screen where the notice is handled, written in the recipient's language. Only notices whose route says `email: 'now'` are mailed. The rest appear in the bell only. Wording comes from dictionary paths derived from the notice code, so a module that adds notices ships its own copy beside them.

## Key elements
- **`staffNoticeEmail(locale, body, link)`** is the only export. It returns an `EmailContent` for the `notifications.staff-notice` template.
  - The subject, meta title, title and summary come from the translator.
  - It builds a `link` with `frontendLink(template, locale, parameters)`, and the `linkLabel` is `notifications.staff-mail.open`.
  - The data also carries `locale`.
- **`taskWhat(t, parameters)`** (private) names a task by its kind (`tasks.task-kind.<kind>`).
  - For `contact` tasks it appends the category (`tasks.task-category.<category>`).
  - It uses `tasks.task-category.none` when no category was chosen.
  - Both are closed codes, so the mail never carries visitor-typed text.
- **`wordsOf(t, body)`** (private) supplies extra interpolation values beyond the notice's params.
  - It adds `what` for the four task codes: `task-opened`, `task-overdue`, `task-due-soon` and `task-assigned`.
  - It returns `{}` for every other code.

## Relationships
- **`./staff-routing`**: supplies the `StaffNoticeBody` and `StaffLink` types. The link, with its `template` and `parameters`, is handed over by whoever wrote the notice.
- **`@infrastructure/adapters/mailer`**: defines the `EmailContent` type this file returns.
- **`@infrastructure/i18n`**: provides `translator(locale)`.
- **`@infrastructure/http/frontend-link`**: provides `frontendLink`, which turns the link into a localized URL.

## Notes
- The wording key is derived from the notice code by replacing `.staff.` with `.staff-mail.`. For example, `<module>.staff.<kind>` becomes `<module>.staff-mail.<kind>`. Each code therefore needs `subject`, `meta-title`, `title` and `summary` entries under that path.
- Only `subject` and `summary` are interpolated with the params and `what`. `meta-title` and `title` are not.
- The file does not decide whether a notice is mailed. That is set by the route's `email` setting.
