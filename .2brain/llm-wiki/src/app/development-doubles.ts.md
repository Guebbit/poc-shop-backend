---
source: src/app/development-doubles.ts
source_sha256: 8068f4f36e9a87d5aaca1b1d641c9a6936504460d521683fc02fb82b2ed01f52
context_sha256: 407d2f20f2279e622da94200b69c9f30488b037f715c1e317589b3252700883e
generated_at: 2026-12-14T10:42:44.998700+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/development-doubles.ts

## Purpose
Provides the single runtime entry point from `src/` into `scenarios/`. When a process boots with `NODE_ENV=development`, it loads the development doubles at boot, which replaces a per-script `--import`. It uses a runtime `import()` because the production image has no `scenarios/` directory. A static import would break the build and the `src-cannot-reach-scenarios` dependency rule.

## Key elements
- `DEVELOPMENT_DOUBLES_PATH`: the literal `'scenarios/support/development-doubles.ts'`, relative to the working directory. It is a literal because depcruise, knip and tsc cannot follow the computed path used at load time. A unit test asserts that it still names a file.
- `loadDevelopmentDoubles()`: returns `Promise<void>`.
  - Outside development, as reported by `nodeEnvironment()`, it resolves immediately and registers nothing.
  - In development, it joins `process.cwd()` with the path and checks the file with `access`. It then dynamically `import()`s the file.
  - If the file is missing, it throws an `Error`. The message says the image has no `scenarios/` and that production should run with `NODE_ENV=production`.

## Relationships
- `src/main.ts` and `scripts/run-script.ts` call `loadDevelopmentDoubles()`. The header says they are the only callers.
- `src/infrastructure/runtime/config.ts` provides `nodeEnvironment()`, which gates the load.
- `tests/unit/app/development-doubles.test.ts` is the unit test for this module. It checks that `DEVELOPMENT_DOUBLES_PATH` names a real file.
- `tests/unit/scripts/run-script.test.ts` is the test for the script runner that calls this module.
- `scenarios/run-live.ts` and `src/worker.ts` are graph neighbors, but this file does not reference them directly.

## Notes
- Jest does not use this path. It registers its own doubles through `tests/support/setup.ts`.
- Production has no doubles to register, so this function does nothing there.
- Running the production image with `NODE_ENV=development` fails fast with the missing-`scenarios/` error.
- The file is resolved against the current working directory, in the same way `dotenv` resolves `.env`.
- The module header says tsx and ts-jest can both resolve a bare `.ts` path in the dynamic `import()`.
- Further background is in `docs/understand/modules.md`.
