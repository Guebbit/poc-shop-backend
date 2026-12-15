---
source: scenarios/run-live.ts
source_sha256: 73a0463b0e439c619c46a5ac6103b4e6390f3dbb5a95254f5c2ce0d8976de19b
context_sha256: 325abbbccfa5a175d00960dc015baf8cd524de6d8d72e28b6cc5a43422fdf2a9
generated_at: 2026-12-14T10:07:04.187254+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/run-live.ts

## Purpose
The entry point for `npm run e2e:live`. It runs the real application against real Mongo, Redis and RabbitMQ, and adds the demo's reset surface. It boots like `src/main.ts`: tracing first, then the development doubles, then the app, then the signal handlers. A reset is one request that replays rows from memory, so no process has to boot the app and replay the whole shop history.

## Key elements
- **Top-level import order**: `dotenv`, then `mongoose-boot`, then `startTracing()`. This order is deliberate: the environment must load first, Mongoose defaults are read at schema build, and OTel patches express, http and the models as they load.
- **`assertLiveEntryAllowed()`**: the safety guard that runs before anything else in the promise chain.
- **`installEnvironment({...})`**: installs `LIVE_RATE_LIMITS` plus any `DEMO_BANK_TRANSFER` keys that are not already set in the environment. It runs before the app is imported.
- **`loadDevelopmentDoubles()`**: runs before the app and its modules are imported.
- **Dynamic imports**: `../src/app`, `../src/modules`, `@kernel/registry`, `server-lifecycle`, `./support/demo` and `./support/live-broker`.
- **`createApp({ extension })`**:
  - `install` calls `demo.installDemo(app, resolveJobs(enabledModules), broker.createBrokerGate())`.
  - `afterBoot` calls `demo.restoreScenario()`.
- **Lifecycle handling**: `registerSignalHandlers(stop)` handles SIGTERM and SIGINT. `start()` failures go through `lifecycle.failBoot(error, stop)`. Any other boot failure is logged and calls `process.exit(1)`.

## Relationships
- `scenarios/rate-limits.ts`: supplies `DEMO_BANK_TRANSFER` and `LIVE_RATE_LIMITS`, which are installed into the environment.
- `scenarios/support/live-guards.ts`: supplies `assertLiveEntryAllowed`. It refuses a deployment, a run without `NODE_E2E_RUN`, and any non-loopback host.
- `src/app/development-doubles.ts`: `loadDevelopmentDoubles` runs before the app loads.
- `src/infrastructure/config/dotenv.ts`: a side-effect import that loads `.env`.
- `src/infrastructure/config/store.ts`: `currentEnvironment` and `installEnvironment` are used to read and write the environment.
- `src/infrastructure/runtime/mongoose-boot.ts`: a side-effect import that sets Mongoose defaults before any model loads.
- `src/infrastructure/runtime/otel-sdk.ts`: `startTracing` is called before the app loads.
- `src/infrastructure/adapters/logger.ts`: `logger` records the boot failure.
- It also imports `./support/demo` and `./support/live-broker`, which are not in the neighbor list.

## Notes
- It builds the default scenario (`shop`, else `furnished`, else `blank`) before listening. It also mounts `POST /__test/restore` and the rest of the control surface. The routes have no login, hence the guards.
- It differs from `run-server.ts` in three ways:
  - It uses no in-memory Mongo and does not force Redis or the broker to be absent, so a worker must run beside it (`npm run e2e:worker`).
  - It does not force the outbox mail transport, so it sends through SMTP to Mailpit.
  - It raises the rate limits only for the budgets no live spec reads (`LIVE_SPEC_BUDGETS`).
- The environment is installed before the app is imported because a limiter reads its budget once, at import.
- A `.env` that names its own bank-transfer beneficiary keeps it. This lets the `shop` scenario's `order.awaitingTransfer` guarantee hold either way.
