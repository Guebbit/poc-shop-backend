---
source: tests/unit/infrastructure/observability/tracer.test.ts
source_sha256: 7a735f397286f061d392bcddc609b30478f6bc259157fc7b73527960ccaddfdb
context_sha256: 50f5c5f540cbe2a2f093641354eb95a9a920724a9ffb123a78c367d3307ff7f8
generated_at: 2026-12-14T16:28:16.659565+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/observability/tracer.test.ts

## Purpose
Unit tests for the tracing utilities in `tracer.ts` and `span-context.ts`. They run against an in-memory OpenTelemetry tracer provider, so no full SDK is needed. The tests check span lifecycle, error recording, and what is redacted from spans in production versus relaxed environments.

## Key elements
- `setupTestProvider()`: builds a `TracerProvider` with an `InMemorySpanExporter` and a `SimpleSpanProcessor`. It installs the provider and a `StackContextManager` globally by hand. Returns `{ exporter, provider }`.
- `teardownTestProvider(provider)`: shuts the provider down, then calls `trace.disable()` and `context.disable()`.
- `throwing`: a helper callback that throws synchronously before returning a promise.
- `describe('withSpan — success')`: checks that the callback's value is returned and that a finished span with the given name is exported.
- `describe('withSpan — error')`:
  - The error is re-thrown, including when the callback throws synchronously.
  - The span is still ended and exported.
  - An `exception` event is recorded.
  - In development the stack trace is kept.
  - In production the event has only `exception.type`, with no message and no stack.
  - The span status message is the error type plus an `error.type` attribute in production, and the full message in development.
- `describe('getActiveSpanContext')`: with no active span, `traceId` and `spanId` are `undefined`. Inside an active span they match 32-hex and 16-hex patterns.
- `describe('recordErrorOnActiveSpan')`:
  - It does not throw when no span is active.
  - In production it records no stack trace.
  - In production it adds `code.filepath` and `code.lineno` attributes for the top repository-owned stack frame. The test expects the path of this test file.
  - It adds no `code.*` attributes in development.
  - It adds no `code.*` attributes when no stack frame belongs to the repository.
  - It records the exception message when not in production.
  - It accepts non-Error values such as strings.

## Relationships
- `src/infrastructure/observability/tracer.ts`: the module under test. It supplies `getTracer`, `withSpan` and `recordErrorOnActiveSpan`.
- `src/infrastructure/observability/span-context.ts`: supplies `getActiveSpanContext`, which is tested here.
- `tests/support/environment.ts`: imported as `@tests/environment`. `setEnvironment({ NODE_ENV })` switches between production and development behavior within a test.

## Notes
- Each `describe` block creates and tears down its own provider in `beforeEach`/`afterEach` to stay isolated.
- The production redaction tests use an error message containing sensitive-looking data (`dup key {email: "a@b.c"}`) to confirm it does not leak into the exception event or span status.
- The `code.filepath` test depends on the stack frame resolving to this test file's repo-relative path.
- The `getActiveSpanContext` and `recordErrorOnActiveSpan` tests use `startActiveSpan` and end the span manually.
