---
source: tests/unit/infrastructure/config/secret-files.test.ts
source_sha256: 53e804b274dcf556fdcba9aa8176cda77383acbd2d6d861c6f9a2ca0d7caf0f2
context_sha256: 7399b056f0e2109242cec60645c919a7248f71b70e270edd66bec2305f53138c
generated_at: 2026-12-14T16:19:30.162185+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/secret-files.test.ts

## Purpose
Unit tests for `resolveSecretFiles` in `src/infrastructure/config/secret-files.ts`. They pin the loader's contract: `NODE_X_FILE` stands in for `NODE_X`, a password variable (or password file) is merged into its connection URL, nothing is written back to `process.env`, and a secret value never appears in an error.

## Key elements
- **`directory` / `secretFile(name, content)`**: a per-case temp directory (`mkdtempSync` under `tmpdir()`) and a helper that writes one secret file and returns its absolute path. The `resolveSecretFiles` suite creates and removes the directory in `beforeEach`/`afterEach`.
- **`describe('resolveSecretFiles')`**: covers `NODE_X_FILE` handling.
  - It strips exactly one trailing newline and keeps all other whitespace.
  - The file wins over the variable when both are set.
  - An empty file is treated as unset, so the variable keeps its own value.
  - A blank `*_FILE` is ignored.
  - Variables outside the app namespace, such as `GIT_INDEX_FILE`, are untouched.
  - An unreadable file throws an error naming the variable, the path and the error code (`ENOENT`), but no value.
  - The input object is not mutated.
- **`describe('a password merged into its URL')`**: covers password-into-URL merging.
  - `it.each` runs over `NODE_DB_URI`, `NODE_REDIS_URL`, `NODE_RABBITMQ_URL` and `NODE_RATE_LIMIT_REDIS_URL` with their matching `*_PASSWORD` variables, checking that the password is percent-encoded.
  - The existing user is kept, a user-less URL gets an empty user (`redis://:secret@host`), and an existing password is replaced.
  - Multi-host Mongo URIs, `mongodb+srv`, and AMQP URLs are handled.
  - Unparseable URLs are returned unchanged.
  - A URL with no password given is left alone, and a password with no URL does nothing.
  - The password can come from `NODE_DB_PASSWORD_FILE`.
- **`describe('through the config store')`**: integration through `setEnvironment`.
  - A slice (`databaseConfig()`) sees the merged URL, `process.env.NODE_DB_PASSWORD` stays undefined, and `currentEnvironment()` holds the resolved password.
  - The production boot gate (`assertConfig` over `mailConfig.slice` and `antibotConfig.slice`) judges file-supplied values. A non-empty SMTP password file passes, and an empty one fails with `NODE_SMTP_PASS`.

## Relationships
- Tests `resolveSecretFiles` from `src/infrastructure/config/secret-files.ts`.
- `src/infrastructure/config/store.ts`: `currentEnvironment` exposes the resolved environment.
- `tests/support/environment.ts`: `setEnvironment` is imported as `@tests/environment` and loads the test environment, so files are resolved through the store.
- `src/infrastructure/config/define.ts`: `assertConfig` is the boot gate exercised against the slices.
- `src/infrastructure/adapters/config.ts`: supplies `mailConfig` and `antibotConfig` (SMTP and altcha settings).
- `src/infrastructure/runtime/config.ts`: supplies `databaseConfig`.

## Notes
- The "through the config store" tests and the "takes the password from a file" test create their own temp directory and remove it in `try/finally`. The first `describe`'s hooks do not apply to them.
- Multi-host Mongo URIs are tested explicitly because the WHATWG `URL` parser refuses them. The `it.each` case checks the result with `URL.parse`.
- The boot-gate test treats file-only secrets as the production norm. It checks the altcha secret (32 chars) and the SMTP companion settings.
