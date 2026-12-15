---
source: src/types/same-members.ts
source_sha256: 8d9559763e4a84c39f5746a0eca0d74cef97b50a3534e112d20573bec41cd822
context_sha256: 4a7067d675cc5d7ab7122c9766baadc7e5f18d571fd9329db3cbfb9f3027ba1a
generated_at: 2026-12-14T15:15:34.326714+00:00
model: claude-code:claude-sonnet-5-5
---

# src/types/same-members.ts

## Purpose
Provides a single, reusable compile-time check that two unions name exactly the same members. It exists so that pairs of values that must not drift (for example, a list owned by the app tier and the contract's enum of the same values) can assert equality at type level, causing `tsc` to fail if a member is added on only one side.

## Key elements
- `SameMembers<TA, TB>`: exported type that resolves to `true` only when `TA` and `TB` are mutually assignable (`[TA] extends [TB]` and `[TB] extends [TA]`). Otherwise it resolves to `false`.

## Relationships
The graph neighbors (`src/infrastructure/adapters/image-signatures.ts`, `src/modules/account/domain/revocation.ts`, `src/modules/audit-logs/model.ts`, `src/modules/locales/model.ts`, `src/types/index.ts`) are related via the dependency graph. The file itself imports nothing. Its documented usage pattern is `const X: SameMembers<A, B> = true`, which fails to compile if the two unions diverge. `src/types/index.ts` is its sibling in the types folder.

## Notes
- Both checks are wrapped in tuples (`[TA]`, `[TB]`) to prevent distributive conditional behavior over unions, so the comparison is on the whole union rather than per member.
- This is a type-only module with no runtime output. The check is enforced only where a consumer assigns `true` to a `SameMembers<...>` constant.
