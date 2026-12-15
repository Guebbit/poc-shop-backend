---
source: src/modules/tasks/emails.ts
generated_at: 2026-12-14T14:22:52.274852+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/emails.ts

## Purpose
Builds the finished copy of every email the tasks module sends to operators. Language is an argument and the output is resolved text, following the same rule as `@modules/account/emails`. The mails go to the main mailbox (`NODE_SUPPORT_EMAIL`), so they render in `NODE_DEFAULT_LOCALE`. The customer's own words are left untranslated, and the shared `footer` partial is skipped.

## Key elements
- `ContactRequest` – interface for the contact-form fields (`id`, `name?`, `email`, `subject`, `message`, `category?`, `reference?`, `createdAt?`, `reminder?`).
- `ContactReminder` – `'overdue' | 'due-soon'`.
- `taskRef(id)` – the last eight characters of a task id. This is the `[#ref]` used in mail subjects and on staff screens, so a mailbox thread can be matched to its task.
- `contactRequestEmail(locale, contact)` – the operator notification for a new contact request or one of its reminders. It returns `EmailContent` plus a plain-text `text` part.
  - Template: `tasks.contact`.
  - Subject: `<translated prefix> [#ref][ [privacy]]: <task subject>`.
  - Data: translated labels, the name/reference fallbacks, the translated category, a staff link and `createdAt`.
- `contactWaitingEmail(locale, waiting)` – a link-only twin of the above, taking only `id` and `reminder`. Template: `tasks.contact-waiting`. It carries the `[#ref]`, a title, an explanation and the admin link, with no address, name or message text.
- `erasureNoticeEmail(locale, ids)` – tells operators that an erasure deleted contact messages. Template: `tasks.erasure-notice`. It lists only the `[#ref]`s of the deleted tasks, with no personal data, so the mailbox copies can be found and deleted.

## Relationships
- Uses `translator` from `src/infrastructure/i18n/index.ts` to resolve all copy. The `tasks.email-contact.*`, `tasks.email-contact-waiting.*` and `tasks.email-erasure.*` keys are looked up through it.
- Uses `frontendLink` from `src/infrastructure/http/frontend-link.ts`, together with the staff task page from `src/modules/tasks/staff-pages.ts`, to build the staff task link.
- Returns `EmailContent` as defined in `src/infrastructure/adapters/mailer.ts`. The mailer renders the named templates, and `tests/unit/infrastructure/adapters/mailer-templates-shop.test.ts` covers that side.
- Covered by `src/modules/tasks/tests/unit/emails.test.ts` and `src/modules/tasks/tests/integration/erasure-notice.test.ts`.
- Its callers are presumably `src/modules/tasks/services/contact.ts`, `src/modules/tasks/services/personal-data.ts` and the module's `src/modules/tasks/index.ts`. The code here only defines the builders and does not show who calls them.

## Notes
- Reminder variants are chosen by appending `-overdue` or `-due-soon` to the translation keys (`title`, `subject`).
- A `[privacy]` tag is added to the subject when `category === 'privacy'`. A data-protection request owes an answer within a month, so the tag makes it findable at a glance.
- `contactWaitingEmail` is sent while the support mailbox is a help desk. The to-do exists only because the hand-over failed, and a help desk would file a mail carrying the visitor's words as a second conversation, so no personal text is included.
- Fallbacks for a missing name or reference are resolved in code, not in the templates. A template that only interpolates cannot choose between a value and a translated placeholder.
