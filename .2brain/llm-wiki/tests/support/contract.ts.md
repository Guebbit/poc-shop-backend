---
source: tests/support/contract.ts
source_sha256: 3767573dc59545f182f42454523775058dfc7b0ef581cc1fdb4573d3f505ec03
context_sha256: 0495fb87f7940222cbe246ea1d351050aa6ea7205822a3924ffa262dfd5101b8
generated_at: 2026-12-14T15:59:26.146097+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/contract.ts

## Purpose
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
