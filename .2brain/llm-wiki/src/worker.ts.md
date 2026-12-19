---
source: src/worker.ts
source_sha256: d3599dfcc3c5a4e489be216208e4e26eae8612d22ce2eeac0f97dc30bb52a5f2
context_sha256: bfe22ec979ae7d350cd588c2fb109dd61fbb732ed78db5c3e06a17924907c849
generated_at: 2026-12-19T12:29:57.573098+00:00
model: claude-code:claude-sonnet-5-5
---

# src/worker.ts

## Purpose
Entry point of the worker process. It is what `npm run dev:worker`, the `worker` compose service and the `worker` Deployment run. It uses the same image as `main.ts` with a different command. It boots the environment, tracing and development doubles in a fixed order, then builds the worker and starts consuming.

## Key elements
- **Side-effect imports**: `./infrastructure/config/dotenv` loads `.env` into the environment. `@infrastructure/runtime/mongoose-boot` sets Mongoose defaults before any model loads.
- **`startTracing()`** (from `otel-sdk`): starts OpenTelemetry before the models and http load, so it can patch them as they are required.
- **`loadDevelopmentDoubles()`** (from `@app/development-doubles`): registers the development doubles. It is a no-op outside `NODE_ENV=development`. Everything else runs after it resolves.
- **Dynamic imports** of `@app/worker-process` (`createWorker`) and `@infrastructure/runtime/server-lifecycle` (`failBoot`, `registerSignalHandlers`).
- **Boot sequence**: `createWorker()` returns `{ start, stop }`. `registerSignalHandlers(stop)` is called first. Then `start()` runs, and a rejection goes to `failBoot(error, stop)`.
- **Load failure handler**: logs `Could not load the worker.` through `logger.error` with `extractErrorMessage` from `@guebbit/js-toolkit`, and sets `process.exitCode = 1`.

## Relationships
- `k8s/base/worker.yaml` and `k8s/base/worker-heavy.yaml` are the Kubernetes deployments that run this entry.
- `src/app/development-doubles.ts` provides `loadDevelopmentDoubles`.
- `src/infrastructure/config/dotenv.ts` and `src/infrastructure/runtime/mongoose-boot.ts` are imported only for their side effects, and they only read the environment.
- `src/infrastructure/runtime/otel-sdk.ts` provides `startTracing`.
- `src/infrastructure/adapters/logger.ts` provides `logger`, which reports a load failure.

## Notes
- **Import order matters.** `dotenv` comes first, `mongoose-boot` comes before any model, and `startTracing()` runs before the worker loads.
- **Dynamic imports are deliberate.** A static import of the worker would be hoisted above `startTracing()`. The lifecycle file imports the database and the stores, which tracing patches.
- **Boot failures exit non-zero.** `failBoot` tears down what already came up, so a restart policy sees the failure.
- **Signal handling.** SIGTERM and SIGINT stop consuming first and then run `stop`. This is a no-op under jest.
- **Scaling.** Scale by running more copies of this entry, not by forking inside it. See `docs/understand/scaling.md#how-to-run-more-than-one`.
