---
source: jest.config.mutation.js
source_sha256: 8125fe4f88f03c0a6fff70db26e41d06749af12a3e4edc198c943bd2ecf93117
context_sha256: 8ea95f727d77948c02c8d90cb96666bb2427991c9f00ea2f2fd7d93634df776d
generated_at: 2026-12-15T05:52:36.968804+00:00
model: claude-code:claude-sonnet-5-5
---

# jest.config.mutation.js

## Purpose
Jest config used only by Stryker (`npm run mutation`, `npm run mutation:full`). It takes `jest.config.js` and swaps ts-jest for `@swc/jest`, and it collapses the worker pool to one worker. ts-jest type-checks, and its LanguageService cache grows with every mutant until the worker is OOM-killed. swc only transpiles, so it retains nothing. `npm run ts-check` already checks types once. The file's own comments point to a mutation-testing doc under `docs/build/` for background.

## Key elements
- **Module export**: spreads the base config and overrides the fields below.
- `preset: undefined`: removes the ts-jest preset, which is what installs the transform being replaced.
- `testEnvironment`: an absolute path built with `path.join(__dirname, 'tests/support/test-environment.ts')`.
- `maxWorkers: 1`: Stryker already runs `concurrency` full jests at once, so the base config's `CPUs - 2` would multiply the load. `STRYKER_CONCURRENCY` in `.env` is the single knob.
- `workerIdleMemoryLimit: undefined`: dropped along with the pool.
- `testTimeout: 120_000`: four times the base config's 30 s.
- `transform`: spreads the base transforms, then replaces only the `^.+\.tsx?$` matcher with `@swc/jest`. That entry uses the TypeScript parser, `target: 'es2022'` and `module: { type: 'commonjs' }`.

## Relationships
- Requires `jest.config.js` and inherits everything it doesn't override.
- Keeps the `.js` transform entry that `jest.config.js` defines (babel-jest, for the ESM-only `@scure`/`@noble`) by spreading its `transform` first.
- Replaces the `testEnvironment` that `jest.config.js` sets (a `<rootDir>`-relative path) with an absolute path to the same test-environment file.

## Notes
- The absolute `testEnvironment` is needed because Stryker's jest-runner reads config with jest-config's `readInitialOptions`, not the full `normalize()`. `<rootDir>` is therefore never expanded and reaches `require.resolve` as a literal.
- `workerIdleMemoryLimit` must be unset, not just left in place. The base config only sets it for more than one worker, and a limit left on a one-worker run stops jest running in band.
- The longer timeout is needed because instrumented code with per-test coverage runs slower, and one timed-out test in Stryker's initial run fails the whole shard. The file cites a generated-input property test of a money rule, measured 2026-10-07. Hanging mutants are still caught by Stryker's own `timeoutMS`, independently of this setting.
- swc does no type-checking, so type errors will not surface in mutation runs.
