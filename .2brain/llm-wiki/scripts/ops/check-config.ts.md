---
source: scripts/ops/check-config.ts
source_sha256: ec1c5cb78ac0bceb6db7b4a8717bb5efd60c72b8543d2524c032ce29c66add2b
context_sha256: 53e075686c02dc38adb18eff3b851115b8e007e81cf9f741272154c1432aa11d
generated_at: 2026-12-14T10:27:03.923167+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/ops/check-config.ts

## Purpose
A tiny ops entry point (`npm run tool -- config:check`) that validates the environment configuration and exits. It opens no connections and does no work. It exists because the `cron` container's healthcheck only sees that supercronic is alive, and each job judges the configuration itself. A broken `.env` would therefore look like a healthy container whose every job fails. Run before supercronic, this check makes the container fail to start instead.

## Key elements
- `import '@infrastructure/config/dotenv'`: a side-effect import that loads the environment config.
- `runScript(undefined, noop, noop)`: the only logic in the file. It is called with no job (`undefined`) and two no-op async callbacks that resolve immediately.

## Relationships
- `src/infrastructure/config/dotenv.ts`: imported for its side effects. Loading it is what exercises the configuration. This file adds no checks of its own.
- `scripts/run-script.ts`: provides `runScript`, which wraps execution. `runScript` never rejects, since failure is reported through the process exit code, and that is what makes the container fail to start.

## Notes
- The first argument to `runScript` is `undefined` because this is not a scheduled job, so there is no outcome to record. There is nothing opened and nothing to close, so both callbacks are empty.
- `void` plus the `no-floating-promises` ESLint disable is deliberate, because `runScript` never rejects.
- Related docs: `docs/operate/health-checks.md#liveness-and-readiness`.
