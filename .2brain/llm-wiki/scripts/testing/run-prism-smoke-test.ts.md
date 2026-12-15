---
source: scripts/testing/run-prism-smoke-test.ts
source_sha256: b26b5a67a4bd309ab83f338a3fbc4d9f301a86c8c56ec3249260c9310375361d
context_sha256: 11bfc73b07b11f84ad93f441b27715a64fa979fec9ffb529f78301beaba353fb
generated_at: 2026-12-15T06:01:23.512562+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/run-prism-smoke-test.ts

## Purpose
A smoke test of the API contract, run via `npm run test:prism`. It boots Prism (`prism mock openapi.yaml`) and makes one HTTP request. A 2xx response shows the spec is complete enough to mock, because Prism answers from the spec's own examples. It is not part of the pre-commit gate because it binds a real port. The script owns the Prism process it starts, so a failed run can't leave one running.

## Key elements
- `PORT`: the mock server port. It comes from `PRISM_PORT` and defaults to `4010`.
- `PROBE`: the route to request. It comes from `PRISM_PROBE` and defaults to `/`. The comments say `/` is on every tier and is the one route whose body Prism generates from a `$ref`'d schema.
- `BOOT_TIMEOUT_MS`: 30 seconds for Prism to become answerable.
- `prism`: the child process, spawned with `cwd: REPO_ROOT` and `--errors --port <PORT>`. Its stdout and stderr are piped and collected into `output`, which is printed only on failure.
- `stop()`: sends `SIGTERM` to Prism if it is still running. It is registered on the process `exit` event. `SIGINT` calls `process.exit(130)`, which triggers it.
- `finish(code, message)`: stops Prism, logs the outcome, and prints Prism's captured output on failure. It then exits with the given code.
- `waitForBoot()`: fetches the probe URL every 250 ms until the first response arrives, then returns that response so it isn't requested twice. If the deadline passes, it fails the run.
- `main()`: waits for boot. It fails if the response isn't `ok`, and otherwise reports success.

## Relationships
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, the working directory Prism is spawned in.
- `scripts/fail-script.ts`: `failScript` is the `.catch` handler for `main()`, so unexpected rejections end the script as a failure.

## Notes
- Failure paths: spawn error (the message hints that `@stoplight/prism-cli` may be missing), Prism exiting early with a non-zero code, no connection within 30 seconds, or a non-2xx response.
- `main` is wrapped in a function because the package is CommonJS, and esbuild rejects top-level await there.
- The timeout message hard-codes "30s" and doesn't use `BOOT_TIMEOUT_MS`.
- The early-exit handler only fails when the exit code is non-zero.
