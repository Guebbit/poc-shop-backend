---
source: tests/support/contract.ts
source_sha256: 3767573dc59545f182f42454523775058dfc7b0ef581cc1fdb4573d3f505ec03
<<<<<<< HEAD
context_sha256: 0495fb87f7940222cbe246ea1d351050aa6ea7205822a3924ffa262dfd5101b8
generated_at: 2026-12-14T15:59:26.146097+00:00
=======
context_sha256: 364aa5803eb0fa1b14dec176a426b51c9395b87da0d9ba9802b1c7322ee3b203
generated_at: 2026-12-19T06:32:22.047213+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/support/contract.ts

## Purpose
<<<<<<< HEAD
Jest setup file that automatically checks every HTTP response a contract-suite test receives against the OpenAPI contract. It patches supertest so responses are captured as they resolve, then judges them all in a shared `afterEach`. Without it, a response only gets checked if someone writes an explicit assertion at the call site, so setup calls such as logins and seed writes would go unchecked.

Usage is a single side-effect import: `import '@tests/contract';`.

## Key elements
- `responsesThisTest`: module-level array of `Response` objects captured during the current test.
- `SupertestThen`: type restating the signature of supertest's inherited `.then`, so it can be reassigned.
- `patchSupertestThen()`: replaces the `then` method on supertest's `Test` prototype. It pushes each response onto `responsesThisTest`, then forwards to the original `then` and the caller's handlers. The call is made once, when the file loads.
- `beforeEach` hook: clears `responsesThisTest`.
- `afterEach` hook: runs `assertResponseMatchesContract` on every captured response. A mismatch fails the `it()` that produced it.

## Relationships
- `./response-contract` supplies `assertResponseMatchesContract`, the actual judge. This file only wires that judge in.
- `./stub` supplies `asStub`, the one cast used to make the supertest `then` method reassignable.
- The contract test files in the neighbor list (the `tests/contract/` suites under the account, addresses, antibot, api-keys, audit-logs and cart modules) import `@tests/contract`. Each file therefore has its responses auto-judged.

## Notes
- The patch is applied to a shared supertest prototype. It stays scoped because Jest gives each test file its own module registry, so it only runs in files that import this module.
- The patch is on `.then`, so only responses that are awaited (or otherwise resolved through `.then`) are captured.
- A `.then` rejection (`onRejected`) is passed through untouched, and nothing is recorded for it.
- The patch needs an `eslint-disable unicorn/no-thenable` comment, because it patches an existing thenable rather than creating one.
- The fuzz suite deliberately does not import this file. It calls `assertResponseMatchesContract` from `./response-contract` directly so that failures throw inside `fast-check`'s property function and shrink to a minimal input.
- The judge in `./response-contract` uses orval-generated per-status Zod schemas, made strict by `orval.config.ts`, which are derived from `openapi.yaml`.
=======
A Jest setup file that automatically checks every HTTP response a test receives over `api()` against the OpenAPI contract. The actual judging is done by `tests/support/response-contract.ts`. This file only adds the wiring, so a response is checked even if no one wrote an explicit assertion for it, such as a login or seed call used only for setup. Contract suites use it with `import '@tests/contract';` and nothing else.

## Key elements
- `responsesThisTest`: module-level array of responses captured during the current test.
- `SupertestThen`: type that restates the signature of supertest's inherited `.then`, so the file can reassign it.
- `patchSupertestThen()`: replaces `supertest.Test.prototype.then`, which every `await api()...` call resolves through. The replacement pushes each response onto `responsesThisTest` and then calls the caller's `onFulfilled` handler. It uses `asStub` to get past the class-member typing. It is called once when the module loads.
- `beforeEach`: empties `responsesThisTest`.
- `afterEach`: calls `assertResponseMatchesContract` on each captured response. A mismatch fails the `it()` that produced the response.

## Relationships
- Imports `assertResponseMatchesContract` from `./response-contract`, the orval-generated, strict per-status Zod schemas that serve as the judge.
- Imports `asStub` from `./stub` for the prototype cast.
- The contract test files for the account, antibot, api-keys, audit-logs, locales and notes modules listed as neighbors import `@tests/contract`. This installs the patch and hooks in each of those files.

## Notes
- The patch changes a shared prototype. It stays contained because Jest gives each test file its own module registry, so it only runs in files that import `@tests/contract`.
- Responses are judged only in `afterEach`, not at the call site. The failure is attributed to the test, not to the line that made the request.
- The patch covers only responses that resolve through `.then`, meaning awaited calls.
- An `eslint-disable` for `unicorn/no-thenable` is intentional, because the code patches an existing thenable and doesn't create a new one.
- The fuzz suite does not import this file. It calls `assertResponseMatchesContract` directly so a mismatch throws inside `fast-check`'s property function and shrinks to the smallest failing input.
>>>>>>> core
