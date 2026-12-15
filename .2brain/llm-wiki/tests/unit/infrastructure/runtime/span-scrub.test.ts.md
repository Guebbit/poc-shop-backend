---
source: tests/unit/infrastructure/runtime/span-scrub.test.ts
source_sha256: 8bf0a981629f3725436ef6d0dcdd6e5e6f046cd8bab23bf4539dd7e2fb892c42
context_sha256: de0a855596b683cbd9f5b31b4e57c7fcc48f1e05be7ecc137afba4df8cb73ad9
generated_at: 2026-12-14T16:30:49.844328+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/runtime/span-scrub.test.ts

## Purpose
Unit tests for `scrubbingExporter` from `@infrastructure/runtime/span-scrub`. They check that a span recorded by another library (modelled on a Mongo error as the Mongoose instrumentation writes it, with the full message on both the status and the exception event) reaches the inner exporter carrying only the error type, with no personal data.

## Key elements
- `LEAK`: a Mongo duplicate-key error message containing an email address, standing in for personal data that must not be exported.
- `exported(record)`: test helper. It builds an `InMemorySpanExporter` and wraps it with `scrubbingExporter`. It then creates a `TracerProvider` with a `SimpleSpanProcessor` on that wrapper, starts a `db.query` span, runs `record` on it, ends it, and returns the first finished span the inner exporter received.
- `mongoFailure(span)`: test helper. It records an exception named `MongoServerError` with the `LEAK` message and sets the status to `ERROR` with the same message.
- Test cases in `describe('scrubbingExporter')`:
  - The email does not appear anywhere in the serialized status and events.
  - The error type is kept. The status becomes `{ code: ERROR, message: 'MongoServerError' }`, and the exception event attributes become `{ 'exception.type': 'MongoServerError' }`.
  - The `exception.stacktrace` attribute is dropped.
  - The rest of the span stays readable through the copy: the name is `db.query` and `spanContext().traceId` is 32 hex characters.
  - A non-exception event (`cache.miss`) keeps its attributes unchanged.
  - A healthy span with `OK` status passes through unchanged.

## Relationships
- Tests `src/infrastructure/runtime/span-scrub.ts` and imports `scrubbingExporter` through the `@infrastructure` alias.
- `tests/cross-cutting/guarded-steps-stay-unpublished.test.ts` is a graph neighbor. This file does not reference it, so no interaction is visible here.

## Notes
- The tests run the real OpenTelemetry SDK (`TracerProvider`, `SimpleSpanProcessor`) and use `InMemorySpanExporter` as the inner exporter. They do not mock the exporter pipeline.
- The "readable through the copy" test implies the exporter hands the inner exporter a copy of the span, not the original. The test only asserts that the name and trace ID still work.
