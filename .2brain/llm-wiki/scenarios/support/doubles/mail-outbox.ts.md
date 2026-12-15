---
source: scenarios/support/doubles/mail-outbox.ts
source_sha256: 78beaff0e92e47bf8c02f23f0329505bde1cf975985092648f8c0ce27b10a477
context_sha256: 6b6e7aae994f74b719a08ef03bd59f7b19c83db2eaa8213754522c988068c150
generated_at: 2026-12-14T10:09:04.566766+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/doubles/mail-outbox.ts

## Purpose
A test-double mail transport (the `outbox` transport, never shipped) that stores every email in memory instead of sending it. The demo's `GET /__test/emails` endpoint and tests read the stored mail back, so flows like password reset can assert on the token the email carries. It renders no HTML. Specs assert on the template name and data.

## Key elements
- `DemoOutboxEmail` — shape of one recorded send: `to`, `subject`, `template` (template name), optional `token`, optional `locale`, and `lines` (`key: value` strings for primitive template variables).
- `recordDemoEmail(request, templateName, data)` — builds a `DemoOutboxEmail` and adds it to the front of the outbox (newest first).
  - `token` is `data.token` when that is a string. Otherwise it is taken from the `#token=` fragment of `data.linkUrl`, URL-decoded.
  - `locale` comes from `data.locale` when it is a string.
  - `lines` includes only string and number variables.
  - `subject` falls back to `''`.
- `readDemoOutbox()` — returns a copy of the recorded emails, so callers cannot mutate the live list.
- `clearDemoOutbox()` — empties the outbox, intended to be called between e2e specs.
- `outboxMailTransport` — a `MailTransportAdapter` whose `delivers()` always returns `true`. Its `send()` records the mail through `recordDemoEmail` and resolves with `undefined`.

## Relationships
- Implements the `MailTransportAdapter` interface from `src/infrastructure/adapters/mail-transports.ts`.
- Uses the `EmailJobPayload` type from `src/types/index.ts` (via the `@types` alias).
- Registered by `scenarios/support/doubles/register.ts`.
- Its outbox is read back by the demo (`scenarios/support/demo.ts`), per the module doc. The test helper `tests/support/journey-mail.ts` is a related consumer.
- Covered by `tests/unit/scenarios/mail-outbox.test.ts` and `tests/unit/infrastructure/adapters/mailer-transport.test.ts`.

## Notes
- The outbox is module-level state. It is not persisted, so a restart clears it.
- `delivers: () => true` is deliberate. A second factor that mails a code counts as available when a person can read the mail, and the outbox lets them.
- Only primitive string and number variables are recorded in `lines`. Other values, such as objects and booleans, are dropped.
- A non-string `to` is described as stringified before recording. The code only copies `request.to` as-is, so the stringification must happen upstream.
