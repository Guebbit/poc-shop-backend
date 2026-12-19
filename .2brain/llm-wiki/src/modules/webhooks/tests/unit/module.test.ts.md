---
source: src/modules/webhooks/tests/unit/module.test.ts
source_sha256: c8bef38a2f0a9529e9d13ab8a0cf4c84aea0bc6b6fcd9b7b09fddacc82d2b167
context_sha256: 955cf1d6f5ebcd2e8a9e8ae4ea296e0006b77d99c785684cbb1ff624499faa3d
generated_at: 2026-12-19T12:27:48.565062+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/unit/module.test.ts

## Purpose
Unit tests for the webhooks module's own boot gate: the required `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY` declared on the module manifest. The tests run it through `assertModuleConfig` instead of inspecting manifest data, because the manifest wiring is part of what makes the check run. The file also tests the module's boot warning about a missing message broker.

## Key elements
- `TOUCHED`: list of env vars this file reads (`NODE_ENV`, `NODE_URL`, `NODE_CORS_ORIGIN`, `NODE_WEBHOOK_SECRET_ENCRYPTION_KEY`, `NODE_RABBITMQ_URL`, `NODE_RABBITMQ_PORT`). It is passed to `withoutEnvironmentInThisFile`, which clears them before each case and restores them after the file.
- `configure()`: sets a valid deployment (`NODE_ENV=development`, `NODE_URL=https://api.example.com/`, and a key of `'ab'.repeat(32)`) so each case can break one thing.
- `describe('the secret-ring encryption key')`: `assertModuleConfig([webhooksModule], [])` must throw, with an error matching `/NODE_WEBHOOK_SECRET_ENCRYPTION_KEY/`, when the key is:
  - unset;
  - still the shipped placeholder `your-webhook-secret-encryption-key-here`;
  - long enough in characters but not 32 bytes of hex or base64.

  It must not throw for a valid key.
- `describe('the boot warning')`: spies on `logger.warn` and calls `webhooksModule.onRegistered([])`.
  - With `NODE_RABBITMQ_URL` and `NODE_RABBITMQ_PORT` unset, it expects a warn call whose `message` contains `no message broker`.
  - With `NODE_RABBITMQ_URL` set, it expects no warn call.

## Relationships
- `src/modules/webhooks/module.ts`: the module under test (default export `webhooksModule`). The tests use its manifest config and its `onRegistered` hook.
- `src/kernel/module-config.ts`: provides `assertModuleConfig`, which runs the manifest's config checks.
- `src/infrastructure/adapters/logger.ts`: provides the `logger` whose `warn` method is spied on and mocked in the boot-warning tests.
- `tests/support/environment.ts` (imported as `@tests/environment`): provides `withoutEnvironmentInThisFile` and `setEnvironment` for isolating and setting env vars.

## Notes
- Every config case moves `NODE_ENV` off `test` through `configure()`. The gate short-circuits under the test environment, so a case that left it alone would assert nothing.
- The boot-warning cases don't call `configure()`.
- Each warning test calls `warn.mockRestore()` itself at the end of the case.
- The file header points to `src/modules/orders/tests/unit/config.test.ts` for the same reasoning about testing through `assertModuleConfig`.
