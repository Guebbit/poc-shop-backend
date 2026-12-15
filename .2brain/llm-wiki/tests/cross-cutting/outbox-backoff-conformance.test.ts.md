---
source: tests/cross-cutting/outbox-backoff-conformance.test.ts
source_sha256: 889faac3b5f2b0542d3bb1982ca43d23d75ff3a2fb6ea53b7741fc819e827582
context_sha256: d052576a4809da2e88ec929f83572555102508fcbbaeeec801d25231879c97f9
generated_at: 2026-12-14T15:26:56.322787+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/outbox-backoff-conformance.test.ts

## Purpose
A conformance test that runs the shared case table `shared/cases/outbox-backoff.cases.yaml` against the TypeScript `outboxBackoffMs` function. The same cases must be answered identically by the PHP twin's outbox relay, so this keeps the two implementations' retry backoff in agreement.

## Key elements
- `backoffCase`: a zod schema extending `caseBase` with two fields, `failedAttempts` (positive integer, the number of failed dispatches) and `delayMs` (positive integer, the expected wait before the next attempt).
- `describeCases('outbox-backoff', backoffCase, ...)`: registers a test per case. The callback asserts `outboxBackoffMs(one.failedAttempts)` equals `one.delayMs`.

## Relationships
- `src/kernel/outbox.ts`: provides `outboxBackoffMs`, the function under test (imported via the `@kernel/outbox` alias).
- `tests/support/cases.ts`: provides `caseBase` and `describeCases` (imported via the `@tests/cases` alias). These supply the shared case-loading and test-registration machinery.

## Notes
- The test file doesn't contain the expected values. They live in the shared YAML file, which both the TypeScript and PHP sides consume.
- Both numeric fields must be positive integers, so a case with zero attempts or zero delay would fail schema validation.
- `expect` is used without an import, so it relies on a global test runner.
