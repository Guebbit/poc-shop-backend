---
source: tests/unit/infrastructure/security/constant-time.test.ts
source_sha256: c1359c3a442e842b42e943a50c69ac8e5c34995cdb3ee62a5dac551065bfe522
context_sha256: ddf9986819a8cf32ae527aa44a66d888f37300b125fa380b1548e3ee26bd0d6d
generated_at: 2026-12-14T16:30:53.892703+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/security/constant-time.test.ts

## Purpose
Unit tests for `constantTimeEqual` from `src/infrastructure/security/constant-time.ts`. The tests check only functional behavior: equal inputs return `true`, unequal inputs return `false`, and a length mismatch never throws. The file's header comment says the function's actual timing property (a double-hash with no timing branch on the inputs' own lengths) can't be observed from a functional test, so it is not tested here.

## Key elements
- `describe('constantTimeEqual')` is a single suite with five cases:
  - Two equal strings (`'shared-secret'`) return `true`.
  - Two different strings of the same length (`'aaaaaaaa'` vs `'bbbbbbbb'`) return `false`.
  - Two strings of different lengths (`'short'` vs `'a-lot-longer-than-that'`) return `false` and do not throw.
  - An empty string against a non-empty string returns `false`.
  - Two empty strings return `true`.

## Relationships
- Imports `constantTimeEqual` through the `@infrastructure/security/constant-time` path alias, which resolves to `src/infrastructure/security/constant-time.ts`. This is the only module under test.

## Notes
- Passing these tests shows correct equality results and no length-mismatch exception. It does not show constant-time behavior.
- Uses global `describe`, `it` and `expect`, with no explicit test-framework imports.
