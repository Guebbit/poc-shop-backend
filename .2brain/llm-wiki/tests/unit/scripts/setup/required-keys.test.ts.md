---
source: tests/unit/scripts/setup/required-keys.test.ts
source_sha256: a92371abacf112b95fb4385e4b0bfe064b4a41389c60a11c24c04765624e10f3
context_sha256: 7dc02954e6a4c2a0c5a2d15254140a6afd26be9bf6118ddf4672485a96389767
generated_at: 2026-12-14T16:51:14.829083+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/setup/required-keys.test.ts

## Purpose
Unit tests for `fillableKeys()`, which lists every placeholder environment variable that `npm run setup` can fill. The list is derived from the enabled modules and app-level checks rather than a hand-maintained list, so a new module's secret is covered as soon as it declares one. The tests therefore avoid hard-coding per-module expectations.

## Key elements
- `describe('fillableKeys')`: calls `fillableKeys()` once and runs three assertions against the returned entries (each has a `key` field).
- Well-known secrets test: the key names must include `NODE_TOKEN_ACCESS`, `NODE_TOKEN_REFRESH` and `NODE_METRICS_TOKEN`.
- No-placeholder test: `NODE_URL` must not appear. It is required, but it is an operator's own value with no placeholder to replace.
- No-duplicates test: each key appears once, even when several modules declare it.

## Relationships
- Imports `fillableKeys` from `scripts/setup/required-keys.ts`, the only unit under test. The tests check its output shape and contents, and nothing is mocked.

## Notes
- The first line, `// requires-module: account, observability`, is a header comment that declares the modules this test needs. The well-known session and metrics secrets presumably depend on those modules being enabled. This is an inference, since the file doesn't show how the header is consumed.
- The header comment says this file should never need editing when a module adds a secret. Only the three baseline keys are asserted.
