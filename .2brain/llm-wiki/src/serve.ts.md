---
source: src/serve.ts
source_sha256: bf3093e8c1deb5c50efeb11d3436658cdb8aa17e6dae63b4dc624e33f4da51cb
context_sha256: 0350da3c6c1c7a0be6b2a18264e4a48b1f443e9818a25082a09aaec3e943eda2
generated_at: 2026-12-14T15:14:45.501568+00:00
model: claude-code:claude-sonnet-5-5
---

# src/serve.ts

## Purpose
Executable entry point (`#!/usr/bin/env node`) that builds the app with `createApp()`, registers process signal handlers, and starts it listening. It is the one place that actually calls `start()`. `main.ts` imports this rather than `./app` directly when it wants the app built, serving, and gracefully closed on a signal.

## Key elements
- `createApp()` destructured into `{ start, stop }`: the single app instance this process serves.
- `registerSignalHandlers(stop)`: SIGTERM/SIGINT trigger the app's graceful shutdown. The file's own comment says it is a no-op under jest.
- `start().catch(error => failBoot(error, stop))`: starts listening. On a boot failure, `failBoot` tears down whatever already came up and exits non-zero. The promise is deliberately not awaited (`void`).
- No exports; the module works through side effects.

## Relationships
- `src/app.ts`: provides `createApp()`, which returns `start` and `stop`.
- `src/infrastructure/runtime/mongoose-boot.ts`: imported first, purely for its side effect. Mongoose defaults must be set before any model loads.
- `src/infrastructure/runtime/server-lifecycle.ts`: provides `registerSignalHandlers` and `failBoot`.

## Notes
- Import order matters: the `mongoose-boot` side-effect import must stay above `./app`.
- The file is deliberately thin. `createApp` has no opinion on whether the process should serve traffic. `tests/support/http.ts` and `scenarios/apply.ts` build the app without serving it, so no environment variable is needed to switch serving off.
