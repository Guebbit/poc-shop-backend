---
source: tests/integration/span-client-address.test.ts
source_sha256: 58d022646292ab0f9758b69460752f39c7cce28e50dd4e5d168a35527703aabd
context_sha256: f1a66e7a82130efdf36b45318ddf031ea1d8942b1305bfaf67a73a00b9bf93b0
generated_at: 2026-12-14T15:50:32.975442+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/span-client-address.test.ts

## Purpose
Integration test verifying that a server span's `client.address` attribute reflects the address Express resolves through `trust proxy` (`request.ip`), not the leftmost `X-Forwarded-For` entry, which a caller can forge. It mounts the real `installSecurity`, so it also proves the stamping middleware is registered after `trust proxy` is configured. The span is a stub because the OpenTelemetry instrumentation is not started in a test worker.

## Key elements
- `appWithSpan()` — builds an Express app with one stub span. It first adds a middleware that calls `onIncomingRequest(span, incoming)`, mimicking `HttpInstrumentation`'s `requestHook`. It then calls `installSecurity(app)` and registers a `GET /` route that ends the response. It returns `{ app, setAttribute }`, where `setAttribute` is the jest mock to assert on.
- The stub span is created with `asStub<Span>`. It has an initial `attributes['client.address']` of `198.51.100.99`, plus mocked `setAttribute`, `setAttributes` and `addLink`.
- Test "digests request.ip, not the leftmost X-Forwarded-For…": runs with `NODE_TRUST_PROXY_HOPS=1` and `NODE_LOG_PERSONAL_FIELDS=hash`. It sends `X-Forwarded-For: 198.51.100.99, 203.0.113.7` and expects `setAttribute` last called with `('client.address', correlationDigest('203.0.113.7'))`.
- Test "is left alone in plain mode": runs with `NODE_LOG_PERSONAL_FIELDS=plain` and expects `setAttribute` not to have been called.

## Relationships
- `src/app/security.ts` — `installSecurity` is the real implementation under test. Its middleware ordering relative to `trust proxy` is what the test exercises.
- `src/infrastructure/runtime/otel-sdk.ts` — provides `onIncomingRequest`, the hook that receives the span and request.
- `src/infrastructure/security/pseudonymise.ts` — provides `correlationDigest`, used to compute the expected digested value.
- `tests/support/environment.ts` — `withEnvironmentOverrides` sets the env vars for each test.
- `tests/support/stub.ts` — `asStub` casts the partial object to a `Span`.
- `tests/unit/infrastructure/runtime/otel-sdk.test.ts` — a unit-level neighbor covering the same otel-sdk module. This file only imports `onIncomingRequest` from it and does not import the unit test.

## Notes
- The test calls `onIncomingRequest` before `installSecurity`, as the real instrumentation hook runs before Express handles the request. The attribute is therefore expected to be set later, once the trusted address is known.
- The stub span's initial `client.address` (`198.51.100.99`) matches the forged leftmost `X-Forwarded-For` value. The digest assertion therefore fails if the span value were derived from the header instead of `request.ip`.
- Uses `supertest` against the Express app directly, with no real HTTP server or OTel SDK.
