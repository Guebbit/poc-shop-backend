---
source: tests/cross-cutting/security-headers-conformance.test.ts
source_sha256: 65701ba9d6c88468dbf3c003fb058f28dc9d6f6377f3c57f7b41bef7928aa628
context_sha256: 7c1dd9fff15eb10f8da27042dcf71751e84f0297dbd5e188e4949a8435bcce70
generated_at: 2026-12-14T15:29:47.924336+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/security-headers-conformance.test.ts

## Purpose
Conformance test that checks the security headers added by `installSecurity` against the shared case list `shared/cases/security-headers.cases.yaml`. The PHP twin must answer the same cases identically. It runs against a bare Express app with only the security middleware installed, so every header seen comes from the middleware itself and no route can add or hide one.

## Key elements
- `headerCase`: zod schema extending `caseBase`. It has a required non-empty `header` name, an optional exact `value`, and an optional `absent` flag.
- `answerHeaders()`: builds a fresh Express app and calls `installSecurity(app)`. It adds a `GET /probe` route that returns `{}`, requests it with supertest, and resolves to the response headers.
- `describeCases('security-headers', headerCase, ...)`: runs each case. It looks up the header by its lowercased name. If `absent === true`, it expects the header to be missing (`toBeUndefined()`). Otherwise it expects the value to equal `one.value` exactly (`toBe`).

## Relationships
- `src/app/security.ts` (imported as `@app/security`): provides `installSecurity`, the only code under test.
- `tests/support/cases.ts` (imported as `@tests/cases`): provides `caseBase` and `describeCases`. These supply the shared case-file loading and the per-case test registration, and the file extends and uses them here.

## Notes
- The app is rebuilt for every case, so cases do not share state.
- A case with neither `absent: true` nor a `value` compares the header against an undefined `one.value` with `toBe`, so it passes only if the header is missing.
- Header names are lowercased before lookup, matching Node's lowercase response header keys.
