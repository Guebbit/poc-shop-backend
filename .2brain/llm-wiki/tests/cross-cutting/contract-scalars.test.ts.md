---
source: tests/cross-cutting/contract-scalars.test.ts
source_sha256: 5aa41faaa3e04dfb5e753714e59c9054d9309a04058ecf4bba0613f1a00f4c13
context_sha256: 346e6dd44cf6e608469481044ee02e5e5c38e565a061419e2b07a6f063420832
generated_at: 2026-12-14T15:24:11.895646+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/contract-scalars.test.ts

## Purpose
Guards the shared scalars that `infrastructure` declares itself (page size, page, hard-delete default) against the generated OpenAPI contract. `PageSize` and `hardDelete` are single shared components in `openapi.yaml`, but orval emits one constant per operation, so `infrastructure` can't import "the" constant without naming a domain. This test stands in for that import. If the contract changes and the generated constants move while `infrastructure` doesn't, the test fails instead of the API silently returning 422 for a page size the contract calls legal.

## Key elements
- `constantsEndingIn(suffix)`: returns `[name, value]` pairs for every export of the generated module (`@api/schemas.zod`) whose name ends in the suffix. Because it sweeps the generated module rather than a fixed list, new endpoints are covered automatically.
- Canary test: asserts the sweeps for `PageSizeMax` (>5), `PageMax` (>5) and `HardDeleteDefault` (>0) find constants, so a change in orval's naming can't leave an empty sweep that passes trivially.
- Page size tests: every `*PageSizeMax` value must be accepted by `pageSizeSchema`, and `value + 1` must be rejected. This catches the schema being either too strict or too permissive.
- Page tests: the same accept-max and reject-max+1 checks for every `*PageMax` constant against `pageSchema`.
- Hard-delete test: every `*HardDeleteDefault` constant must equal `hardDeleteSchema.parse(undefined)`.
- Id pattern test: among generated `*RegExp` constants, more than 50 must have a `source` equal to `CONTRACT_ID_PATTERN`.

## Relationships
- `src/infrastructure/http/schemas.ts`: supplies `pageSchema`, `pageSizeSchema` and `hardDeleteSchema`, the hand-declared bounds checked against the contract.
- `src/infrastructure/http/ids.ts`: supplies `CONTRACT_ID_PATTERN`. `ids.ts` recognises request-schema id fields by that shared `Id` pattern, so this test fails if the contract's pattern changes.

## Notes
- The test also reads the orval-generated module `@api/schemas.zod`, which is the source of truth the infrastructure constants are compared against.
- The thresholds (>5, >50) are loose lower bounds. The comment in the Id pattern test says 87 fields carry the pattern even on a tier without the shop's schemas.
- Matching is by name suffix, so it depends on orval's naming convention. The canary test is there to detect drift.
- Failure messages list the offending constant names and values, which tells you which operation's constant moved.
