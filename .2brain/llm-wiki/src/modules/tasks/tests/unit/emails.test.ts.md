---
source: src/modules/tasks/tests/unit/emails.test.ts
source_sha256: eed431d0c684e409a63b8844ef4df0e4b2220c2cb5a074613c4aee72284a98bf
context_sha256: 692f572bbf6dd70caaa473c1da6b48d00105bb6d67cfb3724ed7918ecd822d59
generated_at: 2026-12-14T14:30:49.385806+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/unit/emails.test.ts

## Purpose
Unit tests for the contact-request notification email built by `contactRequestEmail` and the erasure notice built by `erasureNoticeEmail`. The contact mail goes to an operator rather than a customer. The tests pin down how its subject, data fields, plain-text part and fallbacks are produced.

## Key elements
- **`REQUEST`**: a fixed `ContactRequest` fixture (id, name, email, subject, message, createdAt) used as the base input. Individual tests override fields with spread.
- **`describe('contactRequestEmail')`** checks that:
  - The template is `tasks.contact`.
  - The mail subject is a translated prefix followed by `: <task subject>`.
  - A `reminder` of `'overdue'` or `'due-soon'` gives a distinct subject and title. The subjects start with "Overdue" and "Contact request due soon" respectively.
  - Every subject carries a stable `[#<last 8 chars of id>]` reference, the same for the first mail and for reminders.
  - A privacy-category request adds `[privacy]` to the subject, and other requests do not.
  - The sender's name, email, subject, message and `createdAt` pass through to `data` unchanged, because they are the reply-to details.
  - The category prints as a word (`privacy` → "Personal data", `account` → "Account"), or as "Uncategorised" when none is given.
  - `data.reference`, `data.link` (containing `/tasks/<id>`) and the plain-text `text` part (message, reference, link) are present.
  - The reminder title contains the short id and the sender email.
  - A missing or empty name falls back to the same translated placeholder, never a blank or a raw `tasks.*` key.
  - Every `label*` field is non-empty and not an untranslated key.
  - The locale is carried into `data.locale`, and the Italian title differs from the English one.
- **`describe('erasureNoticeEmail')`**: for two task ids, the subject is exactly `An account was erased: delete the mails for [#702aaaaa] [#702bbbbb]`. `data` contains no `@`, so it exposes no email addresses.

## Relationships
Imports `contactRequestEmail`, `erasureNoticeEmail` and the `ContactRequest` type from `src/modules/tasks/emails.ts`, the only module under test. The tests use no mocks and call these functions directly, with locale `'en'` or `'it'`.

## Notes
- The name fallback is tested for both `undefined` and `''`. The in-test comment says the implementation uses `||` rather than `??`.
- The fallback is translated in the email builder, not in the template, which cannot choose between a value and a placeholder.
- Assertions on English copy ("Personal data", "Uncategorised", "Overdue…") depend on the English translations. Changing that copy will break these tests.
- `describe`, `it` and `expect` are used without imports, so they come from the test runner's globals.
