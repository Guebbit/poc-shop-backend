---
source: src/infrastructure/runtime/busy.ts
source_sha256: c43241ebb9d0f998683457c63e8c019f7b0d2023575e233d6a3cbf7b9350c032
context_sha256: dafa6e1bb85ff006e9025bae82a8bb4b336f2dd95eea76b0bf6e1e534bae1552
generated_at: 2026-12-19T11:05:00.239045+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/busy.ts

## Purpose
Defines `ServiceBusyError`, the single error for "the server is at its limit and will not queue this request", thrown when a bounded queue is full. It is meant to be answered as a 503 with a `Retry-After` hint. This is the same response used for an unreachable dependency or a query killed at its time limit. The request isn't refused. The server is temporarily unable to handle it (RFC 9110 §15.6.4).

## Key elements
- `ServiceBusyError` extends `Error`, with `name` set to `'ServiceBusyError'`.
  - Its constructor takes a `message` that names what was full, for the log line.
  - It means nothing was started, and the same request may succeed shortly.

## Relationships
- `src/infrastructure/http/errors.ts`: the HTTP layer recognises this error there. The doc comment links it to `isInfrastructureError`, which handles the 503 answer.
- `src/modules/browser/services/pdf.ts`: listed as a graph neighbor, so it presumably uses this error. The file content doesn't show how.
- `src/modules/browser/tests/unit/pdf.test.ts`, `src/modules/invoicing/tests/integration/download.test.ts` and `tests/unit/infrastructure/http/errors.test.ts`: test files that neighbor it in the graph. The file content doesn't show what they assert.

## Notes
- The file lives under `runtime/` so that an adapter can throw the error and the HTTP layer can recognise it without either importing the other.
