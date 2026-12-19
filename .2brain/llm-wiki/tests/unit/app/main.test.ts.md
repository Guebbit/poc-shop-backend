---
source: tests/unit/app/main.test.ts
source_sha256: 1523fc98318ebf59727e93d1440d8d65510e1fc7ed7efedf9ce7c09f287f10ec
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T12:42:07.085036+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/main.test.ts

## Purpose
Unit test for the process entry `src/main.ts`. It checks the entry's startup order: environment first, then tracing, then the development doubles, then `serve`. `serve` imports express and mongoose, which OpenTelemetry must patch. It therefore has to load after `startTracing()` runs.

## Key elements
- `order: string[]`: a shared log. Each mock appends its label when it is loaded or called.
- Mocks, each recording a label:
  - `@infrastructure/runtime/otel-sdk`: `startTracing()` pushes `'tracing'`.
  - `@infrastructure/runtime/mongoose-boot`: pushes `'mongoose-boot'` when the module loads.
  - `src/infrastructure/config/dotenv`: pushes `'dotenv'` when the module loads.
  - `src/app/development-doubles`: `loadDevelopmentDoubles()` pushes `'development-doubles'` and returns a resolved promise.
  - `src/serve`: pushes `'serve'` when the module loads.
- The single test imports `src/main`. It waits one `setImmediate` tick so the dynamic `serve` import can settle. It then asserts `order` equals `['dotenv', 'mongoose-boot', 'tracing', 'development-doubles', 'serve']`.

## Relationships
No graph neighbors are listed for this file, so it has no dependency-graph links to other files. It is a standalone test.

## Notes
- The test covers ordering only. The mocks return empty objects or trivial values, so it does not test what any collaborator does.
- `serve` is loaded through a dynamic import, which is why the test waits for the event loop before asserting.
- `mongoose-boot` is expected after `dotenv` and before tracing. This is part of the asserted order.
- The mock factories push to `order` when a module is first required. Reordering the imports in `main.ts` changes the recorded sequence and fails the test.
