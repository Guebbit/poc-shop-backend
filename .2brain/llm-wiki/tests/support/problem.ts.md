---
source: tests/support/problem.ts
source_sha256: 99cc09f2a20f8cb267f245f1f09cac2f6961478eb6ccae029b806aa73809350f
context_sha256: 45e2664e9d2f7d8da9758a28df3b56bf29efb030b7587bd83a675b52f68af2df
generated_at: 2026-12-14T16:03:22.721127+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/problem.ts

## Purpose
Test helper for comparing problem-details (error) response bodies. Each body's `instance` is `urn:uuid:` plus the request id, so it differs per request. This file provides a way to strip that member so tests can assert that two requests received "the same answer" on everything else.

## Key elements
- `withoutInstance(body: object): object` — returns a shallow copy of a parsed problem-details body with `instance` set to `undefined`. All other members are kept.

## Relationships
The neighbors are test files that use this helper (the dependency graph links them to it):
- `tests/integration/bad-bodies.test.ts` and `tests/integration/malformed-ids.test.ts` — integration tests of the cross-cutting error responses. The doc comment cites comparing a malformed id against an unknown one as a use case.
- `src/modules/account/tests/contract/code-delivery.contract.test.ts` and `lifecycle.contract.test.ts` — account contract tests.
- `src/modules/account/tests/integration/delete-account.test.ts` and `login-restore.test.ts` — account integration tests.

The doc comment names enumeration guards as a use case: two different inputs must produce indistinguishable errors. This file does not show which of these tests use it for which purpose.

## Notes
- `instance` is set to `undefined`, not deleted. Equality assertions that treat an `undefined` property as absent (e.g. Jest/Vitest `toEqual`) will pass. Strict checks such as `toStrictEqual`, or key-presence checks, will still see the key.
- Only `instance` is removed. Any other per-request value in a body would still make a comparison fail.
