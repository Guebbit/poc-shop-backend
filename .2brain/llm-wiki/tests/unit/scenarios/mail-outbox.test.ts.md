---
source: tests/unit/scenarios/mail-outbox.test.ts
source_sha256: 4b8fc7f73908eda55b8144a3b3dafece7e4801156acb1a9e5f0cc92ba188c675
context_sha256: 69eb23ddf81b716c6cc04389242bf488c4affe18fa44af058c6462085dd61349
generated_at: 2026-12-14T16:35:13.755083+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/mail-outbox.test.ts

## Purpose
Unit tests for the demo profile's `outbox` mail transport (`scenarios/support/doubles/mail-outbox.ts`). The recording matters beyond this repo: a paired frontend's password-reset and verification specs rely on it. In particular, the `token` extracted from a template's link URL must stay correct, because a regression here surfaces as "empty inbox" failures in another repo's suites.

## Key elements
- `afterEach(clearDemoOutbox)`: resets the outbox between tests.
- **Ordering and variables test**: `readDemoOutbox()` returns entries newest first. Primitive template variables become readable lines such as `greeting: Hello` and `count: 2`. The entry also carries `to` and `template`.
- **Locale test**: `locale` is taken from the send's own data (`locale: 'it'`). When the data carries none, the test asserts `toBeUndefined()` on `locale`.
- **Token extraction tests**:
  - The token is lifted from a `linkUrl` `#token=` fragment when no bare `token` variable exists.
  - A bare `token` variable wins over the link's fragment.
  - The token is still found when the link has other query parameters (`?ref=welcome#token=abc123`).
  - A link without a token (the order confirmation link) is asserted with `toBeUndefined()` on `token`.
- **Clear test**: after `clearDemoOutbox()`, `readDemoOutbox()` returns `[]`. The test describes this as the per-spec reset the demo router performs.

## Relationships
- Imports `clearDemoOutbox`, `readDemoOutbox` and `recordDemoEmail` from `@scenarios/support/doubles/mail-outbox` (`scenarios/support/doubles/mail-outbox.ts`), the only module under test. It calls them directly with no mocks.

## Notes
- `recordDemoEmail` is called as `(message, templateName, variables)`, with `message` holding `to` and `subject`.
- Test data uses realistic 32-hex-character tokens and `localhost:8080` URLs, matching the shapes the paired frontend expects.
