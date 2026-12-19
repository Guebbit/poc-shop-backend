---
source: src/infrastructure/runtime/busy.ts
<<<<<<< HEAD
source_sha256: c43241ebb9d0f998683457c63e8c019f7b0d2023575e233d6a3cbf7b9350c032
context_sha256: dafa6e1bb85ff006e9025bae82a8bb4b336f2dd95eea76b0bf6e1e534bae1552
generated_at: 2026-12-14T11:14:23.109835+00:00
=======
generated_at: 2026-12-19T06:14:44.974287+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/runtime/busy.ts

## Purpose
<<<<<<< HEAD
Defines `ServiceBusyError`, the single error for "the server is at its limit and will not queue this request", thrown when a bounded queue is full. It is meant to be answered as an HTTP 503 with a `Retry-After` hint. This is the same answer given for an unreachable dependency or a query killed at its time limit. The server is temporarily unable, and the request itself is not refused (RFC 9110 §15.6.4).

## Key elements
- `ServiceBusyError` (class, extends `Error`): constructor takes a `message` that names what was full, for the log line. It sets `name` to `'ServiceBusyError'`. Its meaning is that nothing was started and the same request may succeed shortly.

## Relationships
- `src/infrastructure/http/errors.ts`: the HTTP layer recognises this error there, and the file's doc comment references `isInfrastructureError` in it. It is mapped to the same 503 + `Retry-After` response as other infrastructure errors. Its test is `tests/unit/infrastructure/http/errors.test.ts`.
- `src/modules/browser/services/pdf.ts`: an adapter-side consumer that is linked to this file in the dependency graph. It is tested by `src/modules/browser/tests/unit/pdf.test.ts`.
- `src/modules/invoicing/tests/integration/download.test.ts`: a test linked to this file in the graph.

## Notes
- The file sits under `runtime/` so adapters can throw the error and the HTTP layer can recognise it without either importing the other.
- The class has no fields beyond the message and name. It carries no retry delay of its own, so the `Retry-After` value is not defined here.
=======
Defines `ServiceBusyError`, the single error used when the server is at its limit and won't queue more work because a bounded queue is full. It is meant to be answered as a 503 with a `Retry-After` hint. This is the same answer given for an unreachable dependency or a query killed at its time limit. The server is temporarily unable. The request itself is not refused (RFC 9110 §15.6.4).

## Key elements
- `ServiceBusyError` (exported class, extends `Error`): signals that a bounded queue was full, nothing was started, and the same request may succeed shortly.
  - Constructor takes a `message` that names what was full, for the log line.
  - Sets `name` to `'ServiceBusyError'`.

## Relationships
- `src/infrastructure/http/errors.ts`: the module doc points to `http/errors.ts#isInfrastructureError` as the place where this kind of "server temporarily unable" condition is answered as a 503. This file has no imports, so the HTTP layer can recognise the error without either side importing the other.
- `tests/unit/infrastructure/http/errors.test.ts`: the HTTP errors unit test is a graph neighbor. The file itself shows no direct link.

## Notes
- It lives under `runtime/` so that an adapter can throw it and the HTTP layer can recognise it, with neither importing the other.
- The class carries no extra fields. It has no retry delay or status code. Mapping to 503 and `Retry-After` happens elsewhere.
>>>>>>> core
