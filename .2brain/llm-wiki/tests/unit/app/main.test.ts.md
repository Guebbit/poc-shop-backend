---
source: tests/unit/app/main.test.ts
<<<<<<< HEAD
source_sha256: 1523fc98318ebf59727e93d1440d8d65510e1fc7ed7efedf9ce7c09f287f10ec
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-15T06:42:20.852938+00:00
=======
generated_at: 2026-12-19T06:33:31.129765+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/main.test.ts

## Purpose
<<<<<<< HEAD
Unit test for the process entry `src/main.ts`. It checks the startup order: environment first, tracing next, development doubles after that, and `serve` last. `serve` pulls in express and mongoose, which OpenTelemetry must patch. So `serve` has to load after `startTracing()` runs.

## Key elements
- `order` is a string array that records the sequence in which the entry's collaborators are touched.
- Jest module mocks, each of which pushes a marker into `order`:
  - `@infrastructure/runtime/otel-sdk` exports `startTracing`, which pushes `'tracing'` when called.
  - `@infrastructure/runtime/mongoose-boot` pushes `'mongoose-boot'` when loaded.
  - `src/infrastructure/config/dotenv` pushes `'dotenv'` when loaded.
  - `src/app/development-doubles` exports `loadDevelopmentDoubles`, which pushes `'development-doubles'` and resolves.
  - `src/serve` pushes `'serve'` when loaded.
- The single test, `loads the environment, starts tracing, loads the development doubles, then serves`, imports `src/main`. It then waits one `setImmediate` tick so the dynamic import of `serve` can settle. Finally it asserts `order` equals `['dotenv', 'mongoose-boot', 'tracing', 'development-doubles', 'serve']`.

## Relationships
The graph lists no neighbors. The test imports only `src/main` and replaces its collaborators with the mocks above. These are the dotenv config, the mongoose-boot and OTel SDK runtime modules, `development-doubles` and `serve`.

## Notes
- The mocks have side effects at module load: `mongoose-boot`, `dotenv` and `serve` record their marker in the factory. Their position in `order` therefore reflects when `main.ts` first requires or imports them.
- `tracing` and `development-doubles` are recorded when their functions are called, not when the modules load.
- The `setImmediate` wait is needed because `serve` is loaded with a dynamic import.
=======
Unit test for the process entry `src/main.ts`. It checks the startup order: environment first, tracing next, development doubles after that, and `serve` last. `serve` loads express and mongoose, which OpenTelemetry must patch. That means `serve` has to be imported after `startTracing()` runs.

## Key elements
- `order: string[]`: a shared log that each mocked collaborator appends to when it is touched.
- Module mocks (`jest.mock`):
  - `@infrastructure/runtime/otel-sdk`: `startTracing` pushes `'tracing'`.
  - `@infrastructure/runtime/mongoose-boot`: pushes `'mongoose-boot'` when the module is loaded.
  - `src/infrastructure/config/dotenv`: pushes `'dotenv'` when the module is loaded.
  - `src/app/development-doubles`: `loadDevelopmentDoubles` pushes `'development-doubles'` and resolves.
  - `src/serve`: pushes `'serve'` when the module is loaded.
- The single test imports `src/main`, waits one `setImmediate` tick, and asserts `order` equals `['dotenv', 'mongoose-boot', 'tracing', 'development-doubles', 'serve']`.

## Relationships
No graph neighbors. The file is self-contained within the dependency graph. It only interacts with the modules it mocks, listed above, and the entry `src/main.ts`, which it imports dynamically.

## Notes
- `serve` is a dynamic import in `main.ts`. The test waits a `setImmediate` tick so that import can settle before it asserts.
- Because the mocks are factories that push to `order` on load, the order checks both module-load order and call order.
- The mocks are factory-style, so the real modules never run. The test checks sequencing only, not what each collaborator does.
>>>>>>> core
