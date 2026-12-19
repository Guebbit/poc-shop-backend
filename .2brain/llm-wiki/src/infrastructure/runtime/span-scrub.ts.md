---
source: src/infrastructure/runtime/span-scrub.ts
source_sha256: 2f01c430a353006287e85e49d6c0215fb8f2d3e22d5111932b64f6b7fe783d1f
context_sha256: a164d590dbb01e192862de3275855e0fb2e5cb6aa00a4c3b7471510b5ca7ff2e
generated_at: 2026-12-19T11:06:21.803868+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/span-scrub.ts

## Purpose
Wraps an OpenTelemetry `SpanExporter` so that, just before spans leave the process, error text is removed and only the error's type is kept. It targets spans recorded by other libraries (e.g. the Mongoose instrumentation, which puts `err.message` on the span status and the exception event). An instrumentation's own options can't prevent this, and a Collector processor only protects deployments that run ours, so this is the last place to scrub. The module doc points to `docs/operate/opentelemetry.md#who-may-name-a-trace`.

## Key elements
- `scrubbingExporter(inner)` (exported): returns a `SpanExporter` that maps every span through `scrubSpan` and then calls `inner.export`. `shutdown` delegates to `inner`. `forceFlush` delegates if `inner` defines it and otherwise resolves immediately.
- `scrubSpan(span)` (internal): returns a scrubbed `ReadableSpan`.
  - Returns the span unchanged if its status isn't `ERROR` and it has no events.
  - For events named `exception`, keeps only `exception.type` and `exception.escaped`. Other events pass through untouched.
  - Computes the error type from the `error.type` attribute, falling back to the first exception event's `exception.type`.
  - Rebuilds the status as `{ code }`. If the code is `ERROR` and the type is a string, the status message becomes that type. Otherwise there is no message.
  - Returns a `Proxy` over the original span that overrides only `events` and `status`.
- `KEPT_EXCEPTION_ATTRIBUTES`: the allowlist of exception event attributes (`exception.type`, `exception.escaped`).

## Relationships
- `src/infrastructure/runtime/otel-sdk.ts`: it sits in the same runtime folder as this file's graph neighbor. This file's `scrubbingExporter` is the kind of wrapper an SDK setup applies around the exporter it builds. The file content shown doesn't confirm how it's wired.
- `src/modules/account/two-factor/registry.ts`: a graph neighbor. The file content shows no direct interaction.
- `tests/unit/infrastructure/runtime/span-scrub.test.ts`: the unit test for this module.

## Notes
- A `Proxy` is used rather than an object spread because `ReadableSpan` is a class instance. Its methods live on the prototype, and a spread would drop them.
- The scrubber is an allowlist: only the exception type and escaped flag survive on exception events. Every other attribute on those events is dropped, including `exception.message` and `exception.stacktrace`.
- Only events named `exception` are scrubbed. Span attributes other than the `error.type` lookup are not touched.
- If the span has an `ERROR` status but no usable type, the status message is dropped entirely.
