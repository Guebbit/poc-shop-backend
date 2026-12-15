---
source: src/infrastructure/observability/tracer.ts
source_sha256: 312a9aad7a631fe3c8a279226322deae029bf7571408c80fda51d7859add70bd
context_sha256: 2df39bc02f718349515417557a6cbd39855e0d90dc7ccaff39fa58f6e0c881ab
generated_at: 2026-12-14T11:10:53.603385+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/tracer.ts

## Purpose
A thin wrapper around the OpenTelemetry API (`@opentelemetry/api`) for creating custom spans anywhere in the app. It imports only the API package, not the SDK. With no SDK registered, every call is a no-op, so tests can run without booting OpenTelemetry.

## Key elements
- **`getTracer()`**: returns `trace.getTracer('boilerplate-node-backend')`. It is called lazily and not stored in a module constant. That way it never captures a no-op tracer at import time, before the real provider is registered.
- **`withSpan(spanName, callback)`**: runs an async callback inside a span opened with `startActiveSpan`.
  - The span is current for the callback's duration, so nested instrumentation attaches as children automatically.
  - On success it sets status `OK` and ends the span.
  - On failure it calls `markSpanFailed`, ends the span, and re-throws. It never swallows errors.
  - The callback runs inside a promise chain, so a synchronous throw still reaches the failure path and the span still ends.
  - It uses `.then(onFulfilled, onRejected)` so the span cannot be ended twice.
- **`recordErrorOnActiveSpan(error)`**: marks the active span as failed without throwing. It does nothing if there is no active span. It deliberately does not call `span.end()`, because the span belongs to whoever opened it.
- **`markSpanFailed(span, error)`** (module-private): sets the `error.type` attribute and an `ERROR` status. It also records an exception event if the value is an `Error`. What it records depends on the environment (see Notes).

## Relationships
- `src/infrastructure/runtime/config.ts`: `isRelaxedEnvironment()` decides how much error detail is recorded.
- `src/infrastructure/adapters/top-app-frame.ts`: `topAppFrame()` supplies the file, line and function for the `code.*` attributes.
- `@guebbit/js-toolkit` (external package): `extractErrorMessage` builds the status message in relaxed environments.
- `tests/unit/infrastructure/observability/tracer.test.ts` is the unit test for this file.
- The other graph neighbors are not imported by this file, and the file does not reference them. They are presumably consumers or related modules, but that cannot be confirmed from this file's content. They are `src/app/error-handling.ts`, the logger and mailer adapters, `src/infrastructure/http/errors.ts`, the TOTP method, the observability metrics controller and its test, and the users presenter.

## Notes
- **Environment-dependent redaction.** Outside development and test (non-"relaxed" environments):
  - The status message is only the error's `name`.
  - Only `{ name }` is recorded as the exception event, with no message and no stack.
  - The top app frame is attached as `code.filepath`, `code.lineno` and, if present, `code.function`.
  - The reason is that messages can carry request data, such as an email in a duplicate-key error, and trace backends retain it.
- In relaxed environments, the full error is recorded and the status message comes from `extractErrorMessage(error, String(error))`.
- A span that is never ended is never exported, which is why `withSpan` always calls `end()`.
- For a non-`Error` thrown value, `error.type` is `typeof error`.
