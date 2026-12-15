---
source: tests/unit/app/config.test.ts
source_sha256: 905662db005c8a192ec1a82903ceb16f026786b40ce9e657af05900775d3c368
context_sha256: 456844c03e0f32c8c0e39a8b87a455a41a998aa7b7daef1f78a63c36f6f31560
generated_at: 2026-12-14T16:08:27.869321+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/config.test.ts

## Purpose
Unit tests for `APP_CONFIG_SLICES`, the app tier's boot-time configuration slices that `src/app.ts` folds into `assertModuleConfig`. The gate's own mechanics (collecting errors, reporting once, skipping presence rules under test) are tested in `tests/unit/kernel/module-config.test.ts`. This file only asserts what the app's slices require and reject.

## Key elements
- `withoutEnvironmentInThisFile([...])`: clears every `NODE_*` variable the file touches (URL, CORS, frontend URL, pseudonym key, SMTP, support email, analytics, mail transport, e2e flag, personal-field logging, antibot, analytics consent) before each test.
- `configure()`: sets a baseline that passes every unconditional check (`NODE_ENV=development`, `NODE_URL`, `NODE_SUPPORT_EMAIL`).
- `assertApp()`: calls `assertModuleConfig([], APP_CONFIG_SLICES)`, wired the way `src/app.ts` wires it.
- `e2eSmtp(host)`: sets up an e2e run (`NODE_E2E_RUN=1`) with an SMTP transport and full credentials pointed at `host`.
- `afterEach` calls `resetAnalyticsProvider()`, because the provider is memoised on first resolve.
- Test groups:
  - **Application-wide variables**: `NODE_URL` is always required. `NODE_CORS_ORIGIN`, `NODE_FRONTEND_URL` and `NODE_PSEUDONYM_KEY` are required only in production. An unset or non-`development` `NODE_ENV` (e.g. `staging`) counts as a deployment for CORS and frontend URL.
  - **Bare environment**: boots with mail, antibot and the email policy all off.
  - **Support address**: `NODE_SUPPORT_EMAIL` is required and must look like an address.
  - **SMTP group**: a host without `NODE_SMTP_USER`, `NODE_SMTP_PASS` and `NODE_SMTP_SENDER` is refused. A fully configured host is accepted.
  - **Mail guards**: an unset `NODE_MAIL_TRANSPORT` is accepted in production. In an e2e run, a real SMTP host or a missing host is refused. `localhost`, `127.0.0.1`, `::1` and `mailpit` are allowed. The `log` and `outbox` transports are allowed with any host. Outside an e2e run, a real host is left alone.
  - **Provider-selector group**: unrecognised `NODE_ANALYTICS_PROVIDER`, `NODE_MAIL_TRANSPORT`, `NODE_LOG_PERSONAL_FIELDS` and `NODE_ANTIBOT_PROVIDER` values are refused at boot. The accepted values checked are `umami`/`posthog`/`none`, `smtp`/`log`/`outbox` and `hash`/`redact`/`plain`.
  - **Antibot provider group**: `altcha` needs `NODE_ANTIBOT_ALTCHA_SECRET`. `turnstile` needs both its site key and its secret. The visible part of the file ends partway through this group.

## Relationships
- `src/app/config.ts`: exports `APP_CONFIG_SLICES`, the subject under test.
- `src/kernel/module-config.ts`: provides `assertModuleConfig`, the gate that runs the slices. It short-circuits under `NODE_ENV=test`.
- `src/infrastructure/observability/analytics/index.ts`: provides `resetAnalyticsProvider`, called after each test to clear the memoised provider.
- `tests/support/environment.ts`: provides `withoutEnvironmentInThisFile` and `setEnvironment` for isolating and setting env vars. It is imported as `@tests/environment`.

## Notes
- Every case must set `NODE_ENV` away from `test`, because the gate does nothing under the test environment and the assertions would otherwise prove nothing. `configure()` does this.
- The antibot checks live in the app tier rather than in the antibot module's manifest. The human-challenge gate is cross-cutting middleware that keeps running even if the module's HTTP routes are not mounted.
- The "boots in production with `NODE_FRONTEND_URL` set" case asserts `.not.toThrow(/NODE_FRONTEND_URL/)`, which only rules out an error mentioning that variable. Other errors would not fail it.
