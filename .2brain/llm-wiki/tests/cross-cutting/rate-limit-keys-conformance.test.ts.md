---
source: tests/cross-cutting/rate-limit-keys-conformance.test.ts
source_sha256: add71fa19bc58a5d16770cf06b3a55ebba4de85581cd6b862be8d165bd168a1e
context_sha256: ab0f00cc2cce80220ce590f100065dc6df286002dd8c98d16da5592ca42b4616
generated_at: 2026-12-14T15:28:21.487670+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/rate-limit-keys-conformance.test.ts

## Purpose
A conformance test that runs the shared case file `shared/cases/rate-limit-keys.cases.yaml` against the TypeScript rate-limit key functions. The same cases are meant to be answered identically by the PHP twin, so the two implementations stay in agreement on how requests are keyed for rate limiting.

## Key elements
- `keyCase`: a zod discriminated union on `kind`, extending `caseBase`. It defines three case shapes:
  - `address`: has `ip` and expected `key`.
  - `block`: has an optional `ip` and expected `key`.
  - `identity`: has `root`, `ip`, an optional `body` record and expected `key`.
- `describeCases('rate-limit-keys', keyCase, ...)`: registers the cases and runs a `switch` on `one.kind`:
  - `address`: asserts `ipKeyGenerator(ip)` from `express-rate-limit` equals `key`. This is the library's default key for "address" budgets, with its own IPv6 /56 mask.
  - `block`: asserts `addressBlockOf(...)` on a stubbed `Request` with the given `ip` equals `key`.
  - `identity`: sets `NODE_PSEUDONYM_KEY` to `root` with `setEnvironment`, then asserts `identityOf(...)` on a stubbed `Request` (`ip`, `body`) equals `key`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts`: supplies the code under test, `addressBlockOf` and `identityOf`.
- `tests/support/cases.ts`: supplies `caseBase` (the base schema for each case) and `describeCases` (the harness that loads and runs the cases).
- `tests/support/environment.ts`: supplies `setEnvironment`, used to set `NODE_PSEUDONYM_KEY` for identity cases.
- `tests/support/stub.ts`: supplies `asStub`, used to build partial `Request` objects.

## Notes
- `address` cases do not exercise project code. They check the third-party `ipKeyGenerator`, which is the default key of every "address" budget.
- Requests are minimal stubs. Only `ip` (and `body` for identity cases) are set, so the key functions are tested against just those fields.
- Imports use the `@infrastructure` and `@tests` path aliases.
