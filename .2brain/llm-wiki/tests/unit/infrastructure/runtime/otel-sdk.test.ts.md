---
source: tests/unit/infrastructure/runtime/otel-sdk.test.ts
source_sha256: 003420bbd1772aee63a9cc438fd51235707b3b4e787979e875f6868b39d0ede4
context_sha256: 921de180cc634d06fd2d703e52654c887eb99dfca491538164ee80b5274c65b3
generated_at: 2026-12-14T16:30:10.339158+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/otel-sdk.test.ts

## Purpose
Jest unit tests for the pure, exported helpers in `src/infrastructure/runtime/otel-sdk.ts`. They deliberately skip `startTracing()`, which monkey-patches express/mongoose/redis/http globally and is unsafe inside a Jest worker shared with other test files. The suite pins that spans reach a real exporter's `export()` at runtime, because a positional-exporter mistake with `BatchSpanProcessor` only fails later, inside `_flushAll()`.

## Key elements
- **`jest.mock('@opentelemetry/exporter-trace-otlp-http')`**: wraps `OTLPTraceExporter` in a `jest.fn` that constructs the real class and shares its prototype. Tests can read the constructor options (headers), and `prototype.export` spies still hit the exporter the processors use.
- **`sampledSpanStub()` / `failedSpan()`**: `asStub<ReadableSpan>` fixtures. The first has just enough to pass `onEnd`'s sampled check and the resource read. The second is an errored span with `error.type: 'MongoServerError'` and a status message containing an email.
- **`exportedStatus(nodeEnvironment)`**: runs a failed span through `buildProcessors()` under a given `NODE_ENV` and returns the status the exporter received.
- **`traceparent(flags)` / `incoming(headers)`**: build a W3C traceparent string and a fake `IncomingMessage` with given headers.
- **`recordingSpan()`**: a stub span with a `jest.fn` `addLink`.
- **`buildProcessors` tests**:
  - With no endpoint, it returns exactly one `NoopSpanProcessor`.
  - Setting only `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT` yields a non-noop processor.
  - A finished span reaches `OTLPTraceExporter.prototype.export` once on `forceFlush`.
  - `NODE_OTEL_EXPORTER_OTLP_HEADERS` is parsed into `{ headers: {...} }` for the exporter.
  - Without that variable, the exporter is constructed with no options (`undefined`).
- **Error text tests**: in production the exported status message is the error type (`MongoServerError`). In development it is the raw message.
- **`redactUrlSecrets` tests**: OAuth `code`/`state` and `email` (including percent-encoded) become `REDACTED`. URLs with nothing to hide are unchanged.
- **`publicEndpointPropagator` tests**:
  - It adopts no remote parent from an inbound `traceparent`.
  - It drops baggage.
  - It still injects `traceparent`.
  - `fields()` returns `['traceparent', 'tracestate']`.
  - An unsampled (`-00`) inbound traceparent still yields a sampled root span with a new trace id.
- **`linkInboundTrace` tests**: a valid traceparent produces an `addLink` with the caller's trace and span ids, and unsampled callers are linked too. A `it.each` table (visible cases: no traceparent, malformed, all-zero trace id) covers inputs that are not linked.

## Relationships
- **`src/infrastructure/runtime/otel-sdk.ts`**: the module under test. It supplies `SERVICE_VERSION`, `buildProcessors`, `linkInboundTrace`, `publicEndpointPropagator`, `onIncomingRequest`, `redactUrlSecrets` and `redisCommandOnly`.
- **`tests/support/stub.ts`**: provides `asStub`, used to build partial span objects.
- **`tests/support/environment.ts`**: provides `withEnvironmentOverrides`, used to set `OTEL_*` and `NODE_ENV` variables per test.
- **`src/infrastructure/security/pseudonymise.ts`**: `correlationDigest` is imported.
- **`package.json`**: imported as `packageJson`.
- **`src/infrastructure/adapters/queue.ts`** and **`tests/integration/span-client-address.test.ts`**: neighbors in the dependency graph. The visible part of this file does not show any direct interaction with either.

## Notes
- The first `buildProcessors` test relies on `OTEL_EXPORTER_OTLP_ENDPOINT` being unset in the suite's ambient environment, and asserts this explicitly.
- With no endpoint, a no-op processor is still registered. With none, the SDK would register no tracer provider and logs would lose their trace ids.
- Spies are on `OTLPTraceExporter.prototype`, because `buildProcessors()` creates its own exporter internally. Each test restores its spy with `mockRestore()` or clears the constructor mock.
