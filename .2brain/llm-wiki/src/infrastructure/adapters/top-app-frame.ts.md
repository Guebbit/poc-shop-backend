---
source: src/infrastructure/adapters/top-app-frame.ts
source_sha256: 012c42b689767c23c258a4fe0eadefd009c24a0c1b6e10279c4bf82353ec8e86
context_sha256: 6f32000b3fdbcdf89bca3e311d0e0f78f967c5d05e289bb1ce86a78d02eb4d8c
generated_at: 2026-12-14T10:53:28.402315+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/top-app-frame.ts

## Purpose

Extracts the first stack frame that belongs to the repository's own code and returns it as a small structured object. Production log lines carry no stack, since stacks expose paths and dependency internals, and the first line of a stack repeats the unmasked message. The top app frame names no data and still says which line failed.

## Key elements

- `AppFrame` (interface): `filepath` (relative to the repo root), `lineno` (1-based), and optional `function`. `function` is absent for anonymous frames and is never invented.
- `FRAME` (private regex): matches one V8 frame line, either `at name (file:line:col)` or `at file:line:col`.
- `topAppFrame(stack, root = process.cwd())`: scans `stack` line by line and returns the first frame inside `root` and outside `node_modules`. It returns `undefined` if `stack` is undefined or no frame qualifies.

## Relationships

- `logger.ts`: the module header cites it as the reason production logs carry no stack. It also explains why this file uses relative imports only: `logger.ts` is on jest's `globalSetup` import chain.
- `tracer.ts`: no interaction is visible in this file.
- `tests/unit/infrastructure/adapters/top-app-frame.test.ts`: the unit test for this module.

## Notes

- Skipped frames:
  - lines that are not frames
  - `node:` internals, because they are not absolute paths
  - files outside `root`, including `..` and `../`-prefixed relative results
  - any path containing a `node_modules` segment
- `file://` prefixes (ESM frames) are stripped before the path is resolved.
- A leading `async ` is removed from the function name.
- The default `root` is the working directory, where production runs `src/main.ts`.
- The file does not depend on the logger. The header points to `docs/operate/winston.md#what-an-error-log-looks-like` for how the result appears in an error log.
