---
source: src/worker.ts
source_sha256: d3599dfcc3c5a4e489be216208e4e26eae8612d22ce2eeac0f97dc30bb52a5f2
context_sha256: 9715015c743338bc66498ee3f3f99b6c2cb7ab20217930c03fb5b78516f41cd0
generated_at: 2026-12-14T15:15:45.495224+00:00
model: claude-code:claude-sonnet-5-5
---

# src/worker.ts

## Purpose
Entry point for the worker process. It is what `npm run dev:worker`, the `worker` compose service and the `worker` Deployment run. It uses the same image as `main.ts` with a different command. It boots the environment, tracing and development doubles in a fixed order, then builds and starts the worker. It exports nothing and runs on import.

## Key elements
- **Side-effect imports** (`./infrastructure/config/dotenv`, `@infrastructure/runtime/mongoose-boot`): load `.env` into the environment and set Mongoose defaults. These must run before any model loads.
- **`startTracing()`**: starts the OpenTelemetry SDK before the worker, models and http load, so OTel can patch them as they are required.
- **`loadDevelopmentDoubles()`**: registers the development doubles. It is a no-op outside `NODE_ENV=development`. The rest of the boot chain runs after it resolves.
- **Dynamic imports**: `@app/worker-process` (`createWorker`) and `@infrastructure/runtime/server-lifecycle` (`failBoot`, `registerSignalHandlers`) are loaded together with `Promise.all`.
- **Boot sequence**:
  - `createWorker()` returns `{ start, stop }`.
  - `registerSignalHandlers(stop)` is called. SIGTERM and SIGINT stop consuming first, then run `stop`. It is a no-op under jest.
  - `start()` is called. If it rejects, `failBoot(error, stop)` handles the failure.
- **Final `.catch`**: if loading fails, it logs `Could not load the worker.` with `extractErrorMessage` and sets `process.exitCode = 1`.

## Relationships
- `src/infrastructure/config/dotenv.ts`: imported first for its side effect of loading `.env`.
- `src/infrastructure/runtime/mongoose-boot.ts`: imported for its side effect, so Mongoose defaults are in place before schemas build.
- `src/infrastructure/runtime/otel-sdk.ts`: provides `startTracing`, called before the dynamic imports.
- `src/app/development-doubles.ts`: provides `loadDevelopmentDoubles`, which runs before any job can run.
- `src/infrastructure/adapters/logger.ts`: provides `logger`, used only to report a failure to load the worker.
- Also depends on `@app/worker-process` and `@infrastructure/runtime/server-lifecycle` (dynamic), and on `extractErrorMessage` from `@guebbit/js-toolkit`.

## Notes
- **Do not turn the dynamic imports into static ones.** Static imports are hoisted above `startTracing()`, and the lifecycle file imports the database and stores that tracing patches.
- **Scaling:** run more copies of this entry rather than forking inside it. See `docs/understand/scaling.md#how-to-run-more-than-one`.
- **Exit codes:** a boot failure exits non-zero so a restart policy sees it. `failBoot` tears down what already came up. A failure to load the worker sets `process.exitCode = 1`.
