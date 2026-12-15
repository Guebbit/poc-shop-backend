---
source: src/modules/account/tests/unit/key-ring.test.ts
source_sha256: 40d338fcb267fdba5b8586deebb878594e028b9bae75525af9dd84bb1194c148
context_sha256: 4a7620757e4565e4a52978857edc57dddad04b3b9062157d38af9998c39b2cbd
generated_at: 2026-12-14T11:59:14.573916+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/key-ring.test.ts

## Purpose
Unit tests for the pure `kid` (key ID) math in `src/modules/account/session/key-ring.ts`. No signing happens here. Real-library signing is covered by `session-jwt.test.ts`.

## Key elements
- **`describe('keyId')`**
  - Checks that `keyId` returns the same value for the same secret.
  - Checks that two distinct secrets give different IDs. A ring needs this so a token signed with one member can't verify against another.
- **`describe('keyForId')`**: uses a ring of `['newest-secret', 'oldest-secret']` and checks that:
  - A kid made with `keyId('oldest-secret')` resolves to `'oldest-secret'`.
  - A kid still resolves to the same secret after the ring is reordered or its oldest entry is dropped. This guards against a positional scheme repointing an existing token's `kid` at a different key.
  - A kid that names no current member (a retired secret) returns `undefined`.
  - An absent (`undefined`) kid returns `undefined` and does not fall back to `ring[0]`. Otherwise an unkeyed forgery could pass as signed by the newest secret.

## Relationships
- Imports `keyId` and `keyForId` from `@modules/account/session/key-ring` (`src/modules/account/session/key-ring.ts`), the only module under test.

## Notes
- Tests use only plain strings, with no mocks and no JWT library.
- The `undefined` returns encode the security-relevant behavior: retired or missing kids must fail closed. The test comments say the caller turns `undefined` into a rejection, never a crash.
