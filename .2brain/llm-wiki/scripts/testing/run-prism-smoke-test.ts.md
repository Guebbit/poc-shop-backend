---
source: scripts/testing/run-prism-smoke-test.ts
generated_at: 2026-12-14T10:34:05.925886+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/testing/run-prism-smoke-test.ts

## Purpose
Executable script (`npm run test:prism`) that boots a Prism mock server against `openapi.yaml`, probes one route, and exits 0 on a 2xx answer. Because Prism serves the spec's own examples, a pass shows the OpenAPI document is complete enough to mock. It tests the contract, not the app. It is kept out of the pre-commit gate because it binds a real port, and it owns the Prism child process so failures can't leave one running.

## Key elements
- `PORT`: from `PRISM_PORT`, default `4010`.
- `PROBE`: route requested, from `PRISM_PROBE`, default `/`. `/` belongs to no module, so it is on every tier, and its body is generated from a `$ref`'d schema.
- `BOOT_TIMEOUT_MS`: 30 s allowed for Prism to become answerable.
- `prism`: child process from `spawn('prism', ['mock', 'openapi.yaml', '--errors', '--port', PORT])`, run with `cwd: REPO_ROOT`. stdout and stderr are piped, not inherited.
- `output`: accumulates Prism's stdout/stderr, shown only on failure.
- `stop()`: sends SIGTERM to Prism if it is still running. It is registered on process `exit`, and `SIGINT` exits with code 130.
- `finish(code, message)`: stops Prism, logs the outcome (`info` on 0, `error` otherwise, plus Prism's captured output on failure), and exits.
- `prism.on('error')` and `prism.on('exit')`: a spawn failure (suggests checking `@stoplight/prism-cli` is installed) or a non-zero early Prism exit calls `finish(1, ...)`.
- `waitForBoot()`: polls `fetch` against `http://127.0.0.1:PORT/PROBE` every 250 ms until it gets a response, and fails after the timeout. It returns the first response, so the probe is not repeated.
- `main()`: awaits `waitForBoot()`, fails if `!response.ok`, and otherwise reports success.

## Relationships
- `scripts/modules-on-disk.ts`: supplies `REPO_ROOT`, used as Prism's working directory so the relative `openapi.yaml` path resolves.
- `scripts/fail-script.ts`: supplies `failScript`, attached as `main().catch(failScript)` to handle unexpected throws.

## Notes
- `main` is a wrapper rather than top-level `await` because the package is CommonJS and esbuild rejects top-level await there.
- `--errors` makes Prism reject requests that violate the spec.
- The `exit` hook calls `stop()`, which kills Prism on any exit path: normal, `finish`, ^C or an unexpected throw.
- The timeout message in `waitForBoot` hard-codes "30s" rather than using `BOOT_TIMEOUT_MS`.
- Requires the `prism` binary to be on the path.
