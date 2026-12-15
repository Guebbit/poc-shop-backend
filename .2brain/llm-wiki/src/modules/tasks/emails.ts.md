---
source: src/modules/tasks/emails.ts
generated_at: 2026-12-15T06:31:50.289267+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/emails.ts

## Purpose
Builds the finished copy (subject, plain text, template data) for every email the tasks module sends. Language is an argument, and the output is final text, which is the same rule as `@modules/account/emails`. These mails go to the main support mailbox (`NODE_SUPPORT_EMAIL`), so callers pass `NODE_DEFAULT_LOCALE`. The customer's own words are left untranslated. The mails skip the shared `footer` partial.

## Key elements
- `ContactRequest` is the contact-form shape: `id`, `email`, `subject` and `message`, plus optional `name`, `category`, `reference`, `createdAt` and `reminder`.
- `ContactReminder` is `'overdue' | 'due-soon'`.
- `taskRef(id)` returns the last 8 characters of a task id. This is the `[#ref]` used in mail subjects and on staff screens, so mailbox threads can be matched to tasks.
- `contactRequestEmail(locale, contact)` builds the operator notification for a new contact request or one of its reminders.
  - It returns `EmailContent & { text }` using template `tasks.contact`.
  - The subject is the translated prefix, then `[#ref]`, then an optional ` [privacy]` tag, then the task's own subject.
  - It includes a link to the staff task page.
  - Missing name or reference falls back to a translated "not available" string, resolved in code rather than in the template.
- `contactWaitingEmail(locale, waiting)` is the link-only version, using template `tasks.contact-waiting`.
  - It is sent while the support mailbox is a help desk, which would file a mail carrying the visitor's words as a second conversation.
  - It contains only the `[#ref]`, an explanation and the admin link, with no address, name or message text.
  - It takes only `id` and `reminder`.
- `erasureNoticeEmail(locale, ids)` builds the notice that an erasure deleted contact messages, using template `tasks.erasure-notice`.
  - It lists only the `[#ref]`s of the deleted tasks.
  - It has no text part.

## Relationships
- `src/infrastructure/adapters/mailer.ts` provides the `EmailContent` type. The template names this file returns are `tasks.contact`, `tasks.contact-waiting` and `tasks.erasure-notice`. `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts` is a related test.
- `src/infrastructure/i18n/index.ts` supplies `translator(locale)`, which resolves every translation key this file uses. `src/infrastructure/i18n/context.ts` is also listed as a neighbor, but this file does not import it.
- `src/infrastructure/http/frontend-link.ts` has `frontendLink`, which builds the staff task URL from the staff task page, the locale and the task id.
- `src/modules/tasks/staff-pages.ts` provides `STAFF_PAGES`.
- `src/modules/tasks/index.ts`, `src/modules/tasks/services/contact.ts` and `src/modules/tasks/services/personal-data.ts` are listed neighbors in the same module. They are presumably the senders, but this file does not show that.
- Tests are `src/modules/tasks/tests/unit/emails.test.ts` and `src/modules/tasks/tests/integration/erasure-notice.test.ts`.

## Notes
- The reminder variants append `-overdue` or `-due-soon` to the i18n key suffix, for the title and subject keys.
- A `privacy` category adds a `[privacy]` subject tag. The source's reason is that a data-protection request owes an answer within a month, so the tag makes it easy to spot in the mailbox.
- The erasure notice and the waiting mail deliberately carry no personal data.
