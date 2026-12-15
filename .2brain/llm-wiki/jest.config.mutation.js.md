---
source: jest.config.mutation.js
generated_at: 2026-12-14T09:57:29.560595+00:00
model: claude-code:claude-sonnet-5-5
---

# jest.config.mutation.js

## Purpose
A Jest config used only by Stryker (`npm run mutation`, `npm run mutation:full`). It takes `jest.config.js` and swaps ts-jest for `@swc/jest`, then collapses the worker pool to one. ts-jest type-checks, and its LanguageService cache grows with every mutant until the worker is OOM-killed. swc only transpiles, so it retains nothing. Types are still checked once by `npm run ts-check`. The file's header comment points to a mutation-testing doc under `docs/build/` for more detail.

## Key elements
- **Export**: `{ ...baseConfig, ... }`, which is `jest.config.js` plus the overrides below.
- `preset: undefined`: removes the ts-jest preset that installs the transform being replaced.
- `testEnvironment`: an absolute path built with `path.join(__dirname, 'tests/support/test-environment.ts')`.
- `maxWorkers: 1`: Stryker is already the pool, so the base config's `CPUs - 2` workers would be multiplied per Stryker process. `STRYKER_CONCURRENCY` in `.env` is the single knob for parallelism.
- `workerIdleMemoryLimit: undefined`: dropped along with the pool, because a limit left on a one-worker run stops jest running in band.
- `testTimeout: 120_000`: four times the base config's 30 s. Instrumented code under per-test coverage runs slower, and one timeout in Stryker's initial run fails the whole shard. A hanging mutant is still stopped by Stryker's own `timeoutMS`.
- `transform`: spreads `baseConfig.transform` first, then replaces only the `^.+\.tsx?$` matcher with `@swc/jest`. The swc options are:
  - parser syntax `typescript`
  - target `es2022`
  - module type `commonjs`

## Relationships
- `jest.config.js` is required and spread, so every setting not listed above is inherited from it. That includes the base `.js` transform entry (babel-jest, for the ESM-only `@scure`/`@noble`), which is deliberately preserved.
- It overrides the base config's `testEnvironment` (`<rootDir>/tests/support/test-environment.ts`), which cannot resolve under Stryker.

## Notes
- The `<rootDir>` token in the base `testEnvironment` doesn't resolve under Stryker. Its jest-runner reads the raw config with `readInitialOptions`, which doesn't run jest-config's `normalize()`, so the token reaches `require.resolve` as a literal. The absolute path avoids this.
- Changes to `jest.config.js` flow into mutation runs automatically. Only the keys overridden here are decoupled from it.
- `swc` does no type-checking, so type errors will not fail mutation runs.
