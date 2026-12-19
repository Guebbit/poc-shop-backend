---
source: tests/integration/span-client-address.test.ts
source_sha256: 58d022646292ab0f9758b69460752f39c7cce28e50dd4e5d168a35527703aabd
context_sha256: f1a66e7a82130efdf36b45318ddf031ea1d8942b1305bfaf67a73a00b9bf93b0
<<<<<<< HEAD
generated_at: 2026-12-14T15:50:32.975442+00:00
=======
generated_at: 2026-12-19T06:30:49.188325+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/integration/span-client-address.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Integration test proving that a server span's `client.address` attribute is derived from the address Express resolves via `trust proxy` (`request.ip`), not from the leftmost `X-Forwarded-For` entry, which a caller can forge. Because it mounts the real `installSecurity`, it also verifies that the stamping middleware runs after `trust proxy` is configured.

## Key elements
- `appWithSpan()`: builds an Express app and returns `{ app, setAttribute }`.
  - It creates a stub `Span` with `asStub<Span>`. The stub has an initial `client.address` of `198.51.100.99`, a `jest.fn()` `setAttribute`, and `setAttributes` and `addLink` mocks.
  - A first middleware calls `onIncomingRequest(span, incoming)`. This imitates what `HttpInstrumentation`'s `requestHook` does before Express handles the request.
  - It then calls `installSecurity(app)` and adds a `GET /` route that just ends the response.
- Test "digests request.ip, not the leftmost X-Forwarded-For a caller can write":
  - It runs with `NODE_TRUST_PROXY_HOPS=1` and `NODE_LOG_PERSONAL_FIELDS=hash`.
  - It sends `X-Forwarded-For: 198.51.100.99, 203.0.113.7`.
  - It expects the last `setAttribute` call to be `('client.address', correlationDigest('203.0.113.7'))`.
- Test "is left alone in plain mode":
  - It runs with `NODE_LOG_PERSONAL_FIELDS=plain`.
  - It expects `setAttribute` not to be called.

## Relationships
- `@app/security` (`src/app/security.ts`): `installSecurity` is used for real, covering trust-proxy setup and the middleware ordering.
- `@infrastructure/runtime/otel-sdk` (`src/infrastructure/runtime/otel-sdk.ts`): `onIncomingRequest` is the hook under test, called with the stub span.
- `@infrastructure/security/pseudonymise` (`src/infrastructure/security/pseudonymise.ts`): `correlationDigest` computes the expected digest of the resolved client IP.
- `@tests/environment` (`tests/support/environment.ts`): `withEnvironmentOverrides` sets the env vars for each test.
- `@tests/stub` (`tests/support/stub.ts`): `asStub` casts the partial span object to `Span`.
- `tests/unit/infrastructure/runtime/otel-sdk.test.ts`: a related neighbor in the graph. This file does not import it.

## Notes
- The OpenTelemetry instrumentation is not started in the test worker, so the span is a stub and `onIncomingRequest` is invoked by hand.
- The stub span's initial `client.address` of `198.51.100.99` is the spoofed leftmost XFF value. The test checks that this value is overwritten with the digest of the trusted-hop address `203.0.113.7`.
>>>>>>> core
