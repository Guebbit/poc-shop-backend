---
source: tests/support/journey-mail.ts
source_sha256: d5bf88ff4df710efbf2eed12dea5817a39459ddb4e4b0ac300438c36385467e4
context_sha256: d1726cdc51e04850ef8dfb719a0fcb84cf1deacaa7f707371fb32b78fbd88997
generated_at: 2026-12-14T16:01:49.081393+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/journey-mail.ts

## Purpose
Test helpers for reading the mail that a journey (integration) test caused. The `outbox` mail transport keeps every send in memory, and this file provides lookup by recipient and template so journeys can assert on what was sent.

## Key elements
- `useOutboxMail()`: calls `setEnvironment({ NODE_MAIL_TRANSPORT: 'outbox' })` so the case's mail goes to the in-memory outbox. Meant for `beforeEach`, since overrides reset per case.
- `mailsTo(to, template)`: returns every outbox mail of one template sent to one address, oldest first. It reads `readDemoOutbox()`, filters, and reverses the result.
- `waitForMail(to, template)`: polls with `eventually` until at least one matching mail exists, then returns the newest. It throws `Error("no <template> mail reached <to>")` if none is found.

## Relationships
- `scenarios/support/doubles/mail-outbox.ts`: supplies `readDemoOutbox` and the `DemoOutboxEmail` type, which are the source of all mail data.
- `tests/support/environment.ts`: `setEnvironment` is used to switch the mail transport to `outbox`.
- `tests/support/eventually.ts`: `eventually` is the polling primitive behind `waitForMail`.
- The journey tests are the consumers: `an-accounts-whole-security-life`, `bought-returned-refunded`, `quiet-for-three-years`, `the-hold-that-was-never-paid` and `the-provider-disagrees`, all under `tests/integration/journeys/`.

## Notes
- The outbox is deliberately never cleared between steps. A journey can then assert "sent exactly once", which a clear would hide if a second send happened.
- Addresses are unique per journey, so mail from other cases in the same process never matches.
- Signup and reset mail are sent after the response, so use `waitForMail` for those rather than a single read.
- Do not call `waitForMail` while the clock is frozen, because `eventually` reads the clock for its deadline.
