---
source: tests/unit/kernel/bearer.test.ts
source_sha256: 8ac7fbd71cefa863b3462ed025910a997c32487b52c64de2d419304ab10285eb
context_sha256: 427271a094bc6cbe435c518e1f856f7ca9b736610d9b73a6cc2984d2c198513d
generated_at: 2026-12-14T16:32:39.629245+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/bearer.test.ts

## Purpose
Unit tests for `bearerOf`, the single `Authorization: Bearer` header parser that both the guard and the logout read with. The tests pin down which header values yield a token and which yield nothing.

## Key elements
- `describe('bearerOf')` with two table-driven (`it.each`) cases:
  - **Accepted headers** return the token:
    - `'Bearer abc.def'` returns `'abc.def'`.
    - `'bearer abc'` returns `'abc'`. The scheme is case-insensitive.
    - `'BEARER   abc'` returns `'abc'`. Multiple spaces after the scheme are allowed.
  - **Rejected inputs** return `undefined`:
    - `undefined`
    - `''`
    - `'Basic abc'`
    - `'Bearer'`
    - `'Bearer a b'`, which has extra whitespace-separated content after the token.
    - `'Bearerabc'`, which has no separator after the scheme.

## Relationships
- Imports `bearerOf` from `@kernel/cookies` (`src/kernel/cookies.ts`), the only module under test. The header comment says the guard and the logout both rely on this function.

## Notes
- The tests assert only the return value (a token string or `undefined`). They don't cover how callers handle a missing token.
