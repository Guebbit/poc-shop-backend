---
source: tests/unit/app/main.test.ts
generated_at: 2026-12-14T16:08:59.891892+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/main.test.ts

## Purpose
Unit test for the process entry `src/main.ts`. It verifies the startup order: environment first, tracing next, development doubles after that, and `serve` last. `serve` loads express and mongoose, which OpenTelemetry must patch, so it has to be imported only after `startTracing()` has run.

## Key elements
- `order: string[]`: a shared log that each mock appends to when it is touched.
- Module mocks, each pushing a marker:
  - `@infrastructure/runtime/otel-sdk`: `startTracing()` pushes `'tracing'`.
  - `@infrastructure/runtime/mongoose-boot`: pushes `'mongoose-boot'` when the module loads.
  - `src/infrastructure/config/dotenv`: pushes `'dotenv'` when the module loads.
  - `src/app/development-doubles`: `loadDevelopmentDoubles()` pushes `'development-doubles'` and resolves.
  - `src/serve`: pushes `'serve'` when the module loads.
- The single test imports `src/main`, waits one `setImmediate` tick, then asserts `order` equals `['dotenv', 'mongoose-boot', 'tracing', 'development-doubles', 'serve']`.

## Relationships
No graph neighbors; the file is self-contained within the dependency graph. At runtime it imports `src/main.ts` and replaces that entry's collaborators (listed above) with `jest.mock` doubles.

## Notes
- `serve` is loaded with a dynamic import, so the test yields with `setImmediate` to let that promise settle before asserting.
- `jest.mock` factories push to `order` at module-load time for `dotenv`, `mongoose-boot` and `serve`. For `tracing` and `development-doubles`, the push happens when the function is called. The order therefore reflects both load order and call order.
- The mocks use a mix of path aliases (`@infrastructure/...`) and relative paths.
