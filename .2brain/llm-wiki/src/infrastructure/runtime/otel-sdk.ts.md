---
source: src/infrastructure/runtime/otel-sdk.ts
source_sha256: 0f5e2e95250151023c62901834c5f530821f3f5015afdb8f71da0686204080a8
context_sha256: 67bd9512b6f28937228093c4bd7ddbdfb0768e15c29a9f55d547904a64b57a76
generated_at: 2026-12-14T11:15:20.571424+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/otel-sdk.ts

## Purpose
Bootstraps the OpenTelemetry Node SDK for the app. It must be imported before `serve` loads the instrumented libraries (express, http, the models, redis). The instrumentation packages patch those modules at `sdk.start()`, so anything loaded earlier produces no spans. The file also holds the span-level privacy and security logic: it scrubs URLs, Redis statements and caller addresses, and it controls whether an inbound trace context is trusted.

## Key elements
- **`NodeSDK` setup**: Wires a resource (service name and version from `package.json`), `OTLPTraceExporter` (OTLP over HTTP/protobuf), `BatchSpanProcessor` and `NoopSpanProcessor`. It uses `scrubbingExporter` from `span-scrub`. The instrumentations are HTTP, Express, Mongoose and Redis, not the full auto-instrumentations bundle. The setup code itself is past the visible part of the file.
- **`redactUrlSecrets(target)`** (exported): Takes a request target (path plus query) and returns it with sensitive data masked.
  - It replaces the values of secret query parameters with `REDACTED`. The parameters are the `traceUrlSecrets` list from `shared/rules/log-redaction.yaml` (such as OAuth `code`, `state` and `email`) and any name that `isSensitiveKey` flags.
  - It replaces emails and IPs in other values with a stand-in.
  - It masks credential shapes in the path, in parameter names and in values.
  - It returns the input unchanged when nothing needed masking.
- **`redactIncomingUrl`** (internal): For incoming server spans, overwrites `url.path` and `url.query` when redaction changed them. It never writes an absolute-form target's scheme, userinfo or host.
- **`standIn(address)`** (internal): Picks the replacement for an email or IP according to `NODE_LOG_PERSONAL_FIELDS`. `hash` gives the `correlationDigest`, `redact` gives `[REDACTED]`, and `plain` gives the raw value.
- **`redisCommandOnly(commandName)`** (exported): Records only the Redis command name as the span statement, with no arguments. Arguments are keys and values, and a rate-limit key can carry an IP.
- **`publicEndpointPropagator()`** (exported): Injects `traceparent` on outgoing calls. It never adopts an inbound trace context and never reads `baggage`. This stops callers from choosing the trace id or forcing sampling.
- **`trustedIngressPropagator`** (internal): A W3C trace-context plus baggage composite, used behind a trusted ingress (`NODE_TRUSTED_INGRESS`).
- **`linkInboundTrace(span, request)`** (exported): Parses a valid inbound `traceparent` against an empty context and adds it to the incoming span as a span link. This keeps correlation without giving the caller control of the trace.
- **`ADDRESS_ATTRIBUTES`**: Lists the span attributes that hold a caller's IP, starting with `client.address` and `network.peer.address`. The list is cut off in the visible part of the file.

## Relationships
- **`./config`**: Supplies `isRelaxedEnvironment`, `loggingConfig` (for `NODE_LOG_PERSONAL_FIELDS`) and `tracingConfig`.
- **`../adapters/log-scrub`**: Supplies `isSensitiveKey`, `maskCredentialShapes`, `maskMessage`, `normalizeKey` and `redactionRules`. Spans therefore use the same redaction rules as logs.
- **`../security/pseudonymise`**: `correlationDigest` produces the hashed address, so a trace and its logs can be correlated.
- **`./span-scrub`**: `scrubbingExporter` is imported here to wrap the exporter.
- **`package.json`**: Read for the service name and version.
- **Tests**: `tests/unit/infrastructure/runtime/otel-sdk.test.ts`, `tests/integration/span-client-address.test.ts` and `tests/cross-cutting/log-redaction-conformance.test.ts` are related to this file through the dependency graph.
- **Entry points and other neighbors**: `src/main.ts`, `src/worker.ts`, `src/app.ts`, `src/app/security.ts`, `src/infrastructure/runtime/server-lifecycle.ts` and `scenarios/run-live.ts` are neighbors in the dependency graph. The visible part of the file doesn't show how they interact with it.

## Notes
- **Import order**: The import order matters because the instrumentations patch modules at `sdk.start()`.
- **Relative imports**: Imports are relative (for example `./config`) because this file loads before path aliases are wired.
- **Redaction markers**: Span attributes and logs use `[REDACTED]`. URL attributes use bare `REDACTED`, as the OTel `url.query` spec does, and brackets would be percent-encoded in a query.
- **Inbound trace ids**: The public-endpoint propagator drops inbound trace ids and keeps them only as span links. This is the same idea as `WithPublicEndpoint` in the Go SDK.
