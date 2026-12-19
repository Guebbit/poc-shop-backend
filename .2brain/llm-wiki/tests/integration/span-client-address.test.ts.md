---
source: tests/integration/span-client-address.test.ts
source_sha256: 58d022646292ab0f9758b69460752f39c7cce28e50dd4e5d168a35527703aabd
context_sha256: f1a66e7a82130efdf36b45318ddf031ea1d8942b1305bfaf67a73a00b9bf93b0
generated_at: 2026-12-19T12:38:10.205944+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/span-client-address.test.ts

## Purpose
Integration test that a server span's `client.address` attribute reflects the address Express resolves through `trust proxy` (`request.ip`), not the leftmost `X-Forwarded-For` entry a caller can forge. It mounts the real `installSecurity`, so it also checks that the span-stamping middleware is installed after `trust proxy` is configured. The span is a stub because the OpenTelemetry instrumentation is not started in a test worker.

## Key elements
- `appWithSpan()`: builds an Express app and returns `{ app, setAttribute }`.
  - It creates a stub `Span` via `asStub<Span>`. The stub has an initial `client.address` of `198.51.100.99` and a `jest.fn()` `setAttribute`.
  - A first middleware calls `onIncomingRequest(span, incoming)`. This imitates `HttpInstrumentation`'s `requestHook`, which runs before Express sees the request.
  - It then calls `installSecurity(app)` and adds a `GET /` route that ends the response.
- Test "digests request.ip, not the leftmost X-Forwarded-For a caller can write":
  - It runs with `NODE_TRUST_PROXY_HOPS=1` and `NODE_LOG_PERSONAL_FIELDS=hash`.
  - It sends `X-Forwarded-For: 198.51.100.99, 203.0.113.7`.
  - It expects the last `setAttribute` call to be `('client.address', correlationDigest('203.0.113.7'))`.
- Test "is left alone in plain mode":
  - It runs with `NODE_LOG_PERSONAL_FIELDS=plain`.
  - It expects `setAttribute` not to be called.

## Relationships
- `@app/security` (`src/app/security.ts`): `installSecurity` is used for real. The test depends on its `trust proxy` setup and its middleware ordering.
- `@infrastructure/runtime/otel-sdk` (`src/infrastructure/runtime/otel-sdk.ts`): provides `onIncomingRequest`, the hook that receives the stub span and the incoming request. `tests/unit/infrastructure/runtime/otel-sdk.test.ts` is the unit-level test for the same module.
- `@infrastructure/security/pseudonymise` (`src/infrastructure/security/pseudonymise.ts`): `correlationDigest` computes the expected digest value.
- `@tests/environment` (`tests/support/environment.ts`): `withEnvironmentOverrides` sets the env vars for each test.
- `@tests/stub` (`tests/support/stub.ts`): `asStub` casts the partial span object to `Span`.

## Notes
- With one trusted hop, the spoofed leftmost XFF value (`198.51.100.99`) must not be used. The digest of the next entry, `203.0.113.7`, is expected.
- In plain mode no attribute rewrite happens, so the span keeps its initial value.
- The stub span has no real OpenTelemetry instrumentation behind it. The test only observes the `setAttribute` calls.
