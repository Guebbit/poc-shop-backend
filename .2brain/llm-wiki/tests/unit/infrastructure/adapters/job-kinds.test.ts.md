---
source: tests/unit/infrastructure/adapters/job-kinds.test.ts
source_sha256: 09e27881506df3e5d308bfbccaa367d21369fe3387111e9e1fff951148385c2f
context_sha256: 00a3e26818e9e814f42a003283866891f5013f580373971e2673a1854f2f6e36
generated_at: 2026-12-14T16:14:39.829896+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/job-kinds.test.ts

## Purpose
Unit tests for `isServedBy` in `src/infrastructure/adapters/job-kinds.ts`, which decides which worker role takes which kind of job. The tests pin down the routing split: mail-type work must not queue behind image decoding, and decoding must not run in the process sized for mail.

## Key elements
- **Exclusivity test**: for every kind in `JOB_KINDS`, checks that exactly one of the roles `'standard'` and `'heavy'` serves it. This is data-driven, so new kinds added to `JOB_KINDS` are covered automatically.
- **Heavy routing test**: a `heavy` job is served by the `heavy` role and not by `standard`.
- **Standard routing tests**: `light` and `external` jobs are served by `standard` and not by `heavy`.

## Relationships
- Imports `JOB_KINDS` and `isServedBy` from `@infrastructure/adapters/job-kinds` (`src/infrastructure/adapters/job-kinds.ts`), the only module under test. It calls `isServedBy(role, { kind })` with a job-like object that has only a `kind` field.

## Notes
- The explicit routing tests name the kinds `heavy`, `light` and `external`. A kind added to `JOB_KINDS` is checked only for being served by exactly one role. Which role serves it is not asserted.
- The role list in the exclusivity test (`'standard'`, `'heavy'`) is hardcoded. A new role would not be included in that check unless the list is updated.
