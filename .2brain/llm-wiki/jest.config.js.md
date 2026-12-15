---
source: jest.config.js
source_sha256: 656290c27f05dbe2ba3e632f73ee528974ac52db84a0c69764715df5fca69c4a
context_sha256: c897766ec8a026ce7676d6aa06310f5f199c47e1cc5a15ec0049195cdcaa62ef
generated_at: 2026-12-14T09:57:17.068473+00:00
model: claude-code:claude-sonnet-5-5
---

# jest.config.js

## Purpose
Jest configuration for the default unit run, and the base that the other jest configs extend. It is a `.js` file rather than JSON so its settings can carry comments. Coverage is not measured; the header treats the mutation score as the test-quality number and points to a build doc on coverage and confidence.

## Key elements
- **`process.env.DOTENV_PATH` override**: set at top level to a nonexistent path under `tests/support/`. This makes `dotenv/config` (imported by `src/app.ts`) a no-op, so tests never load the developer's `.env`.
- **`readEnvFile()` / `envFileValues`**: reads `.env` once with `util.parseEnv`, without merging it into `process.env`. It returns `{}` when no file exists.
- **`DEPTH_KNOBS`**: an allowlist (`TEST_FUZZ_RUNS`, `TEST_PROPERTY_RUNS`, `TEST_PROPERTY_RUNS_DB`, `TEST_RACE_SIZE`). Any value found in `.env` is copied into `process.env` with `??=`, so a real environment value wins. The harness reads them in `tests/support/knobs.ts`.
- **`DEFAULT_MAX_WORKERS` (2) and `DEFAULT_WORKER_MEMORY_MB` (1400)**: fallbacks for a bare `npx jest`.
- **`fromEnvironment(name, fallback)`**: resolves a positive integer from the real environment, then `.env`, then the fallback.
- **`maxWorkers`**: taken from `JEST_WORKERS`.
- **Exported config**:
  - Uses the `ts-jest` preset and a custom `testEnvironment` (`tests/support/test-environment.ts`).
  - `testMatch` is `**/tests/**/*.test.ts`, with a 30s `testTimeout`.
  - `cacheDirectory` defaults to a `.cache/jest` folder under `node_modules` and can be moved with `JEST_CACHE_DIRECTORY`.
  - `workerIdleMemoryLimit` is set only when `maxWorkers > 1`.
  - `globalSetup`, `globalTeardown` and `setupFiles` point into `tests/support/`.
  - `setupFilesAfterEnv` runs three files in order: file sandbox, environment reset, fail-on-warning.
  - `transform` uses `ts-jest` (with `tsconfig.jest.json`, ignoring diagnostic 151002) for TS, and `babel-jest` with the CommonJS modules plugin for JS.
  - `transformIgnorePatterns` carves exceptions out of the `node_modules` ignore for `@scure`, `@noble`, `@mdit-vue`, `jose`, `oauth4webapi`, `openid-client` and `sitemap`.
  - `moduleNameMapper` covers the aliases `@api`, `@types`, `@tests`, `@app`, `@infrastructure`, `@kernel`, `@modules`, `@domain-primitives` and `@scenarios`. It also stubs `puppeteer-core` and the `sitemap` xmllint module.

## Relationships
- **`jest.config.broker.js`, `jest.config.storage.js`, `jest.config.replicas.js`, `jest.config.zammad.js`**: each owns a test tree that this config excludes through `testPathIgnorePatterns`.
  - `tests/broker/` needs a real RabbitMQ and no database.
  - `tests/storage/` needs a real S3-compatible server and no database.
  - `tests/replicas/` boots several app copies behind a proxy over one Mongo.
  - `src/modules/*/tests/real-zammad/` needs a booted Zammad.
- Per the comments, these configs extend this file. The top-level `DOTENV_PATH` override and the depth-knob promotion therefore reach them too. `jest.config.replicas.js` runs no `setupFiles` or `globalSetup`, which is why both are done at module top level.
- **`jest.config.mutation.js`**: also extends this file. Any config that narrows `maxWorkers` after spreading this one must drop `workerIdleMemoryLimit` as well, and the mutation config is the cited example.

## Notes
- Worker sizing for the npm scripts is not decided here. It comes from `scripts/testing/machine-budget.ts` via `scripts/testing/run-suite.ts`, and its command-line flags override this file. The defaults here only cover ad-hoc runs such as `npx jest --onlyChanged` or an IDE gutter button. This file is CommonJS and cannot import that ESM module.
- `JEST_WORKERS` (shell or `.env`) overrides the worker count, and `JEST_WORKER_MEMORY_MB` overrides the memory limit.
- `workerIdleMemoryLimit` must stay `undefined` for single-worker runs. Setting it there disables Jest's implicit in-band path, and the comment records a run that reported nothing for 87 minutes.
- `DOTENV_PATH` must be a nonexistent path rather than an empty string, because dotenv treats an empty string as unset and falls back to `.env`.
- `.env` is parsed but not merged into `process.env`. Merging would apply real rate limits before `tests/support/setup.ts` could raise them, causing 429s in the concurrency suites.
- The `moduleNameMapper` entry for the xmllint stub matches the specifier, not the importing package. It would affect any package that imports that path, but the comment says `sitemap` is the only installed one that does.
