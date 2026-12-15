---
source: scenarios/support/doubles/register.ts
source_sha256: f44e8d6102cb5edd19c3729f257675375998ce453a3dd54e65b5ddf8ee63de0d
context_sha256: f0a8d2c4f9a3db4e944887bc31a3a4dc339ce5351e55dac908ba71800cd11342
generated_at: 2026-12-14T10:09:41.719592+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/doubles/register.ts

## Purpose
Puts the test doubles into the registries the application resolves from. It is the single list of what a dev, demo or test process fakes. It lives outside `src/`, so production never imports it.

## Key elements
- `registerDoubles(): void`: the only export. It calls `registerModuleDoubles()` (from `./modules.generated`), registers the `'log'` mail transport (`logMailTransport`) and the `'outbox'` mail transport (`outboxMailTransport`), then calls `registerWebhookSinkExemption()`. It is safe to call more than once, because a registry entry is replaced, not duplicated.

## Relationships
- **`scenarios/support/development-doubles.ts`**: calls `registerDoubles()` before the app serves.
- **`tests/support/setup.ts`**: calls `registerDoubles()` once per test file under jest.
- **`tests/unit/scenarios/doubles-registry.test.ts`**: a unit test for the doubles registry. It is related to this file in the graph, but the file content does not show what it asserts.
- **`scenarios/support/doubles/mail-log.ts`**: supplies `logMailTransport`.
- **`scenarios/support/doubles/mail-outbox.ts`**: supplies `outboxMailTransport`.
- **`scenarios/support/doubles/webhook-sink.ts`**: supplies `registerWebhookSinkExemption`.
- **`src/infrastructure/adapters/mail-transports.ts`**: supplies `registerMailTransport`, which this file calls to add the `'log'` and `'outbox'` transports to the mail registry.

## Notes
- `registerModuleDoubles` comes from `./modules.generated`, a generated file.
- The file is deliberately light. It loads only the registries. `mail-transports` imports no `nodemailer`, and the log double loads it on its first send.
- Both callers run before the application is built, before a test's hoisted `jest.mock` and before any request. A double that pulled the payments module in here would break both callers. Doubles that need that module must load it on their first call instead.
