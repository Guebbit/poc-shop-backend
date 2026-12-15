---
source: tests/unit/app/trust-proxy.test.ts
source_sha256: f10dcbad484f900e6fb16fcb5036bbfbc6504bfa81c7fe39fb625964d2965f34
context_sha256: b196fc99afee1b16ce40047b7aab137753d5eb5780cf788a052366000a486a68
generated_at: 2026-12-14T16:09:50.574088+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/app/trust-proxy.test.ts

## Purpose
Unit test that pins down the `trust proxy` setting `installSecurity` leaves on an Express app for a given `NODE_TRUST_PROXY_HOPS`. The setting must be a hop count, and `false` (not `0`) when no proxy is in front. express-rate-limit checks `=== false` to decide that trust proxy is off, and only then does it notice an `X-Forwarded-For` from an uncounted proxy.

## Key elements
- `trustProxyFor(hops)`: helper that sets `NODE_TRUST_PROXY_HOPS` via `setEnvironment`, creates a fresh Express app, calls `installSecurity(app)`, and returns `app.get('trust proxy')`.
- `describe('installSecurity trust proxy')` with two cases:
  - `'0'` yields exactly `false`, not `0`.
  - `1`, `2` and `3` (via `it.each`) yield the same number, passed in as a string.

## Relationships
- `src/app/security.ts` (`@app/security`): provides `installSecurity`, the function under test.
- `tests/support/environment.ts` (imported as `@tests/environment`): provides `setEnvironment`, used to set `NODE_TRUST_PROXY_HOPS` before each call.

## Notes
- The assertions use `toBe`, so `false` and `0` are distinguished.
- Each call builds a new Express app, so cases don't share `trust proxy` state. The environment variable is set per call and is not reset inside this file.
- The header comment says the express-rate-limit warning itself is covered by a separate integration test, `tests/integration/trust-proxy-warning.test.ts`. This file covers only the setting value.
