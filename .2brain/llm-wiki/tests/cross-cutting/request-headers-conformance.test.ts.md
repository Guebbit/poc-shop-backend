---
source: tests/cross-cutting/request-headers-conformance.test.ts
source_sha256: 38089f7e2a57e3bc86ad80434fe33d83d1cb3670981d5cfb308d4cdddd630ab4
context_sha256: 42f304d72fef99d5ec699f0dbe80338c5dab37979ec1ca3d7b2d4a414bf08439
generated_at: 2026-12-14T15:28:45.315726+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/request-headers-conformance.test.ts

## Purpose
A conformance test that runs the shared case file `shared/cases/request-headers.cases.yaml` against the TypeScript header readers `preconditionOf` and `requestIdMiddleware`. The same cases are meant to be answered identically by the PHP twin's header readers, so the two implementations stay in agreement.

## Key elements
- `headerCase`: a zod discriminated union on `kind`, extending `caseBase`.
  - `if-match`: optional `header`, `expect` (`unconditional` | `any` | `tags`), and optional `tags`.
  - `request-id`: optional `header`, `trustedIngress` (boolean), `clientRequestId` (`kept` | `dropped`), and `requestId` (`client` | `generated`).
- `requestWith(name, value)`: builds a stub `Request` whose `get()` returns `value` only for the named header. The name match is case-insensitive.
- `describeCases('request-headers', headerCase, ...)`: runs the per-case body.
  - **`if-match` cases:**
    - Calls `preconditionOf(request, 'row-1')`.
    - Classifies the result as `unconditional` (undefined), `any` (`etags === 'any'`), or `tags`.
    - For `tags`, also checks that `precondition.etags` equals `tags`.
  - **`request-id` cases:**
    - Sets `NODE_TRUSTED_INGRESS` from `trustedIngress`.
    - Runs `requestIdMiddleware` with a stub response that records `setHeader` calls.
    - Asserts that `clientRequestId` is kept or dropped.
    - Asserts that `requestId` equals the incoming header (`client`) or is generated.
    - Asserts that the `x-request-id` response header equals `request.requestId`.

## Relationships
- `src/infrastructure/http/preconditions.ts`: provides `preconditionOf`, the If-Match reader under test.
- `src/app/request-context.ts`: provides `requestIdMiddleware`, the request-ID reader under test.
- `tests/support/cases.ts`: provides `caseBase` and `describeCases`, which load and run the YAML cases.
- `tests/support/environment.ts`: provides `setEnvironment`, used to set `NODE_TRUSTED_INGRESS`.
- `tests/support/stub.ts`: provides `asStub`, used to fake `Request` and `Response`.

## Notes
- The test never builds a real Express request. Only `get` is stubbed on the request, and only `setHeader` on the response.
- The `'row-1'` argument to `preconditionOf` is fixed in the test.
- The test does not reset the environment itself. `setEnvironment` is called only in `request-id` cases.
