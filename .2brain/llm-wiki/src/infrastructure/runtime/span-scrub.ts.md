---
source: src/infrastructure/runtime/span-scrub.ts
source_sha256: 2f01c430a353006287e85e49d6c0215fb8f2d3e22d5111932b64f6b7fe783d1f
context_sha256: e51bc64d01bba33fbdcfdffa3c2d6264a6116a1ccbece00b1fc9dc4cc3dbd029
generated_at: 2026-12-14T11:16:14.697444+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/span-scrub.ts

## Purpose
Provides a span exporter wrapper that keeps an error's type and drops its text, for spans that other libraries recorded. An example is the Mongoose instrumentation, which puts `err.message` on the span status and on the exception event. Instrumentation options can't prevent this, and a Collector processor only protects deployments that run it. This file is the last place before a span leaves the process. See `docs/operate/opentelemetry.md#who-may-name-a-trace`.

## Key elements
- `scrubbingExporter(inner)` is the only export. It wraps a `SpanExporter` so that `export` maps every span through `scrubSpan` before delegating to `inner.export`. `shutdown` delegates to `inner`. `forceFlush` delegates if `inner` defines it, and otherwise resolves.
- `scrubSpan(span)` is internal. It returns the span unchanged if its status isn't `ERROR` and it has no events. Otherwise it does the following:
  - For events named `exception`, it keeps only the `exception.type` and `exception.escaped` attributes (`KEPT_EXCEPTION_ATTRIBUTES`).
  - It rebuilds the status as the original code, and for `ERROR` status only, adds a message that is the type. The type comes from the `error.type` span attribute, else the first exception event's `exception.type`. If the type isn't a string, there is no message.
  - It returns a `Proxy` over the original span that overrides only `events` and `status`.

## Relationships
- `src/infrastructure/runtime/otel-sdk.ts` is a neighbor in the dependency graph and is the likely place where an exporter gets wrapped. The file content doesn't show this.
- `src/infrastructure/adapters/log-scrub.ts` is a neighbor, and probably the log-side counterpart of this scrubbing. The file content doesn't confirm this.
- `docs/understand/defences/disclosure.md` and `src/modules/account/two-factor/registry.ts` are also linked in the graph. This file doesn't reference either directly.
- `tests/unit/infrastructure/runtime/span-scrub.test.ts` is the unit test for this module.

## Notes
- A `Proxy` is used instead of an object spread. A `ReadableSpan` is a class instance whose methods live on the prototype, and a spread would drop them.
- Only exception events are scrubbed. Other events pass through untouched.
- Non-`ERROR` spans that have events still get their exception events cut to the type and escaped attributes. Their status is rebuilt from the code alone, with no message.
- Other span attributes, such as `error.type`, are not filtered. Only events and status are.
