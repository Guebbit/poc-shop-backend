---
source: tests/unit/app/server-timeouts.test.ts
source_sha256: 1bf9193da0710bea1be2943964d86a9a64832d2e18eda44cc994971d27cdf514
context_sha256: 66354d437a00e9b879b87bead43d17cb912d5ef95605f654fa189442e49b8caf
generated_at: 2026-12-14T16:09:37.967393+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/server-timeouts.test.ts

## Purpose
Unit tests for `applyServerTimeouts` in `src/app/security.ts`, which sets socket timeouts on the listening HTTP server. These timeouts are the defence against Slowloris and slow-POST attacks, which the request rate limiter cannot see because it counts requests rather than slow connections. Node's defaults (60s for headers, 300s for the request) barely bound those attacks, so a regression to the defaults would go unnoticed by other suites.

## Key elements
- `serverStub()`: builds a minimal `Server` stub with only `headersTimeout` (60_000), `requestTimeout` (300_000) and `keepAliveTimeout` (5000), matching Node's defaults.
- Header bound test: after `applyServerTimeouts`, `headersTimeout` is `15_000`.
- Request bound test: `requestTimeout` is `120_000`.
- Upload-room test: `requestTimeout` must be greater than `headersTimeout`. The comment says a slow upload up to `NODE_MAX_UPLOAD_BYTES` needs most of the request window, and a mid-upload 408 is worse than the connection it costs.
- Environment override test: `NODE_HTTP_HEADERS_TIMEOUT_MS` (3000), `NODE_HTTP_REQUEST_TIMEOUT_MS` (9000) and `NODE_HTTP_KEEP_ALIVE_TIMEOUT_MS` (72000) each override their matching field. The keep-alive override is configurable so it can be raised above a proxy's idle timeout.
- Invalid-value `it.each`: `'0'` for the headers variable and `'soon'` for the request variable make `applyServerTimeouts` throw an error whose message matches the variable name.

## Relationships
- `src/app/security.ts`: provides `applyServerTimeouts`, the function under test.
- `tests/support/environment.ts`: provides `setEnvironment`, used to set the `NODE_HTTP_*_TIMEOUT_MS` variables per test.
- `tests/support/stub.ts`: provides `asStub`, used to cast the partial object to `Server`.

## Notes
- The default values (15s headers, 120s request) are asserted exactly, so changing them requires updating these tests.
- The test comments say `0` is refused rather than honoured because it would mean "no timeout". It must be rejected outright, at boot by the gate, and not silently replaced by the default.
- The tests call `setEnvironment` with no cleanup in this file, so any reset presumably happens in shared test setup.
