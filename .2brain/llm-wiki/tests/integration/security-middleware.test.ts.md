---
source: tests/integration/security-middleware.test.ts
source_sha256: 4e1af1bd984b3b1ecfab7866ea2a769f94db6e1fb2a7e03d9841ea1ca9a43746
context_sha256: d284f9c796aede50737119f6087ecefc99270e5eceb1d8200c02220cdc571f63
generated_at: 2026-12-14T15:50:10.046696+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/security-middleware.test.ts

## Purpose
Integration tests for properties of the app's security setup that no other test asserts: helmet headers reaching an ordinary API response, a spoofed `X-Forwarded-For` not yielding a fresh rate-limit bucket when `NODE_TRUST_PROXY_HOPS` is `0`, static-file caching and rate-limit exemption, and CORS header exposure. It runs against the real, fully-wired app rather than a synthetic harness, so it proves the repo's own code applied the configuration.

## Key elements
- `remainingOf(response)` — helper that parses the `"global";r=…` value out of the draft-11 `RateLimit` header and returns it as a number (the tests assert it is not NaN, via `toBeNaN`, before comparing).
- `describe('helmet')` — one case: `GET /` has `x-content-type-options: nosniff` and `x-frame-options`, and no `x-powered-by`. It is deliberately not a full-header-set assertion.
- `describe('trust proxy')` — sends two `GET /` requests with different forged `X-Forwarded-For` values and expects `remaining` to drop by exactly one, showing both used the same bucket (the real socket address).
- `describe('static files')` — `beforeAll` creates a digested image and a favicon file under `NODE_PUBLIC_PATH`; `afterAll` removes the directory. Cases:
  - Static requests are not charged against the request budget.
  - Images get `public, max-age=31536000, immutable`.
  - Fixed-name assets such as the favicon get `public, max-age=86400`.
- `describe('CORS')` — takes the first origin from `NODE_CORS_ORIGIN` (default `http://localhost:8080`), sends a preflight to `/notes`, and checks that `idempotency-key` is allowed and that `Retry-After` and `RateLimit-Policy` are exposed.

## Relationships
- `tests/support/api.ts` — supplies `api()` (imported as `@tests/api`), the request client used for every call to the real app.
- `src/infrastructure/config/store.ts` — supplies `currentEnvironment()`, read for `NODE_PUBLIC_PATH` (the static-file sandbox root) and `NODE_CORS_ORIGIN`.

## Notes
- `NODE_PUBLIC_PATH` is read with a non-null assertion at `describe` time, so it must be set by the test environment. The comment says it points at a per-file sandbox, which is empty until the `beforeAll` writes files.
- The trust-proxy and static-budget tests depend on the `"global"` item in the `RateLimit` header. The budget check assumes no other requests consume the bucket between reads.
- The static-asset path is only partly covered here (caching and budget); the file's comments say another test covers its helmet behavior, including the relaxed `Cross-Origin-Resource-Policy`.
- Background is in `docs/understand/security.md#trust-proxy-and-the-two-ways-to-get-it-wrong`.
