---
source: tests/cross-cutting/ssrf-conformance.test.ts
source_sha256: 09739a851d86a79c145c30c2a01f0f19ddc29306acca94d53d62c789ae387d31
context_sha256: f769d68363adf225e109cb3cc387fd30120bcc18099d77e52e0af91e671fa1a1
generated_at: 2026-12-14T15:30:00.874357+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/ssrf-conformance.test.ts

## Purpose
A conformance test that runs the shared SSRF cases in `shared/cases/ssrf.cases.yaml` against `resolveSafeOutboundTarget`. The PHP twin's outbound guard must answer the same cases identically, so this keeps the two implementations in agreement. Every host is a literal IP, so no case triggers DNS.

## Key elements
- `ssrfCase`: a zod discriminated union on `kind`, extending `caseBase`.
  - `address` cases carry an `address` string and `expect` of `allowed` or `refused`.
  - `url` cases carry a `url` string and `expect` as a free string (the expected refusal reason, or `allowed`).
- `outcomeOf(url)`: calls `resolveSafeOutboundTarget`. It returns `'allowed'` on success, or the `SsrfRefusedError.reason` on refusal. Any other error is rethrown.
- `describeCases('ssrf', ssrfCase, ...)`: registers one test per case. Each test calls `clearSsrfExemptOrigins()` first.
  - **url cases:** the outcome must equal `expect` exactly.
  - **address cases:** the address is wrapped in `https://<host>/`, with IPv6 addresses bracketed. The outcome is collapsed to `allowed` or `refused` and compared with `expect`. A refusal must have reason `unsafe-address`.

## Relationships
- `src/infrastructure/adapters/ssrf-guard.ts`: supplies `resolveSafeOutboundTarget`, the function under test, and `SsrfRefusedError`, whose `reason` is inspected.
- `src/infrastructure/adapters/ssrf-exemptions.ts`: supplies `clearSsrfExemptOrigins`. It is called before every case so that no origin exemption changes the result.
- `tests/support/cases.ts`: imported via the `@tests/cases` alias. It supplies `caseBase` (the shared case schema) and `describeCases` (the case loader and runner).

## Notes
- For `address` cases, a refusal must come from the range check and nothing else. The constructed URL is well formed, so any reason other than `unsafe-address` fails the test.
- `url` cases are the place to assert specific refusal reasons for malformed or otherwise disallowed URLs.
