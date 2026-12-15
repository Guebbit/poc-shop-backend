---
source: src/modules/webhooks/tests/unit/module.test.ts
source_sha256: e2fd67dd86ce776f686d8c9867aad0ebfd5f32a622b6daef5fb8d992e08142f6
context_sha256: 955cf1d6f5ebcd2e8a9e8ae4ea296e0006b77d99c785684cbb1ff624499faa3d
generated_at: 2026-12-14T15:01:25.380172+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/module.test.ts

## Purpose
Unit tests for the webhooks module's boot-time configuration gate and its registration warning. The tests run the module through `assertModuleConfig` rather than inspecting the manifest data, so they also verify that the manifest wiring makes the check run at all.

## Key elements
- **`TOUCHED`**: the environment variables the gate reads (`NODE_ENV`, `NODE_URL`, `NODE_CORS_ORIGIN`, `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY`, `NODE_RABBITMQ_URL`, `NODE_RABBITMQ_PORT`). They are cleared before each case and restored after the file by `withoutEnvironmentInThisFile(TOUCHED)`.
- **`configure()`**: sets a valid deployment baseline (`NODE_ENV=development`, a `NODE_URL`, and a 64-character hex `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY`). Each case then breaks one thing.
- **`describe('the secret-ring encryption key')`**: `assertModuleConfig([webhooksModule], [])` must throw, with an error matching `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY`, in three cases:
  - the key is unset;
  - the key is still the shipped placeholder `your-webhook-secret-encryption-key-here`;
  - the key is long enough in characters but is not 32 bytes of hex or base64.

  A valid key must not throw.
- **`describe('the boot warning')`**: spies on `logger.warn` and calls `webhooksModule.onRegistered([])`.
  - With `NODE_RABBITMQ_URL` and `NODE_RABBITMQ_PORT` unset, `warn` is called with an object whose `message` contains `no message broker`.
  - With `NODE_RABBITMQ_URL` set, `warn` is not called.

## Relationships
- `src/modules/webhooks/module.ts`: the default-exported `webhooksModule` under test. Its config declaration and `onRegistered` hook are exercised.
- `src/kernel/module-config.ts`: provides `assertModuleConfig`, which runs the module's declared checks.
- `tests/support/environment.ts`: provides `withoutEnvironmentInThisFile` and `setEnvironment` (imported as `@tests/environment`) for isolating and setting env vars.
- `src/infrastructure/adapters/logger.ts`: the `logger` whose `warn` is spied on and mocked for the boot-warning cases.

## Notes
- Every config case sets `NODE_ENV` away from `test` first. The gate short-circuits under the test environment, so leaving it alone would make the assertions meaningless.
- The boot-warning cases don't call `configure()`. Because `TOUCHED` is cleared before each case, `NODE_ENV` is not set to `development` in those cases.
- Each boot-warning test restores its spy manually with `warn.mockRestore()`. The call comes after the assertion, so a failing assertion would skip it.
