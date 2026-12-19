---
source: src/modules/tasks/emails.ts
source_sha256: c85543cf628770bfab8595070abf67ff4a374a67f661fd8e7f1eb290c52e6725
context_sha256: 11b1f40fab9188718f8b3aafceca97fb764c9d0e35945e7b4068739ee1fd136d
generated_at: 2026-12-19T12:14:43.345439+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/emails.ts

## Purpose
Builds the finished copy (subject, plain text, template data) for every email the tasks module sends. Language is an argument and the output is resolved text, matching the `@modules/account/emails` convention. These mails go to the main support mailbox (`NODE_SUPPORT_EMAIL`), so callers pass `NODE_DEFAULT_LOCALE`. The customer's own words are left untranslated, and the shared `footer` partial is skipped.

## Key elements
- `ContactRequest` is the shape of a contact-form task: `id`, `email`, `subject` and `message`, plus optional `name`, `category`, `reference`, `createdAt` and `reminder`.
- `ContactReminder` is `'overdue' | 'due-soon'`.
- `taskRef(id)` returns the last 8 characters of a task id. This is the `[#ref]` used in mail subjects and on the staff screens.
- `contactRequestEmail(locale, contact)` is the operator notification for a new contact request or one of its reminders.
  - It returns `EmailContent & { text }` using template `tasks.contact`.
  - The subject is `<translated prefix> [#ref][ [privacy]]: <task subject>`.
  - A `privacy` category adds the `[privacy]` tag.
  - It includes a link to the staff task page.
  - Missing name or reference falls back to a translated "not available" string.
- `contactWaitingEmail(locale, waiting)` is the link-only variant, using template `tasks.contact-waiting`.
  - It takes only `id` and `reminder`.
  - It carries the `[#ref]` and the admin link, with no address, name or message text.
- `erasureNoticeEmail(locale, ids)` tells the operator which tasks an erasure deleted. It lists their `[#ref]`s and nothing else, using template `tasks.erasure-notice`.

## Relationships
- `src/infrastructure/adapters/mailer.ts` supplies the `EmailContent` type. The `template` names returned here are resolved by the mailer. `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts` is a neighbouring test of those templates.
- `src/infrastructure/i18n/index.ts` supplies `translator(locale)`, which resolves all the email and task-category translation keys. `src/infrastructure/i18n/context.ts` is also a graph neighbour.
- `src/infrastructure/http/frontend-link.ts` supplies `frontendLink`, which builds the staff task URL from the staff task page, the locale and the task `id`.
- `src/modules/tasks/staff-pages.ts` supplies `STAFF_PAGES`.
- Tests: `src/modules/tasks/tests/unit/emails.test.ts` and `src/modules/tasks/tests/integration/erasure-notice.test.ts` cover this file.
- `src/modules/tasks/services/contact.ts` and `src/modules/tasks/services/personal-data.ts` are graph neighbours. By their names they are the contact and erasure flows these emails serve. `src/modules/tasks/index.ts` is also a neighbour. The file itself doesn't show how any of them call it.

## Notes
- Reminder wording is chosen by appending `-overdue` or `-due-soon` to the translation key, for both the title and subject keys.
- The `name` fallback is resolved in code, not in the template. A template that only interpolates can't choose between a value and a translated placeholder.
- `contactWaitingEmail` exists for when the support mailbox is a help desk. A help desk would file a mail carrying the visitor's words as a second conversation, so that mail has no personal content.
- `erasureNoticeEmail` has no `text` part. It returns plain `EmailContent`.
- A `privacy` request owes an answer within a month, hence the `[privacy]` subject tag.
