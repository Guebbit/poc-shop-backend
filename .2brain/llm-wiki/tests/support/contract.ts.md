---
source: tests/support/contract.ts
source_sha256: 3767573dc59545f182f42454523775058dfc7b0ef581cc1fdb4573d3f505ec03
context_sha256: 0495fb87f7940222cbe246ea1d351050aa6ea7205822a3924ffa262dfd5101b8
generated_at: 2026-12-19T12:40:01.949131+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/contract.ts

## Purpose
A Jest setup file that automatically checks every HTTP response a contract test receives against `openapi.yaml`. It does no schema checking itself. It captures responses from `supertest` and hands them to the judge in `./response-contract`. This means responses used only for setup, such as a login or a seed write, are checked too, even if no test asserts on them.

## Key elements
- `responsesThisTest`: module-level array of `Response` objects captured during the current test.
- `SupertestThen`: a type that restates the signature of supertest's inherited `.then`, because `@types/supertest` declares it as a class member.
- `patchSupertestThen()`: replaces `supertest.Test.prototype.then`, the method every `await api()...` call resolves through. The replacement pushes each response onto `responsesThisTest` and then calls the caller's `onFulfilled`. It uses `asStub` for the one cast needed to make `then` reassignable, and carries an eslint-disable for `unicorn/no-thenable`.
- Module-level call to `patchSupertestThen()`: installs the patch once when the file loads.
- `beforeEach`: clears `responsesThisTest`.
- `afterEach`: runs `assertResponseMatchesContract` on every captured response. A mismatch fails the `it()` that produced the response.

## Relationships
- Imports `assertResponseMatchesContract` from `./response-contract`. That file is the judge: the orval-generated per-status Zod schemas.
- Imports `asStub` from `./stub` for the prototype cast.
- The contract test files listed as graph neighbors (under `src/modules/account`, `addresses`, `antibot`, `api-keys`, `audit-logs` and `cart`, in `tests/contract/`) get this behavior by importing it with `import '@tests/contract';`.

## Notes
- The patch changes a shared prototype, but Jest gives each test file its own module registry. It therefore applies only to files that import this one.
- Because responses are judged in `afterEach`, a failure is reported against the test, not at the call site.
- Only responses that resolve through `.then` (that is, awaited) are captured.
- The fuzz suite deliberately does not import this file. It calls `assertResponseMatchesContract` directly so that the judge throws inside `fast-check`'s property function and failures shrink to the smallest input.
