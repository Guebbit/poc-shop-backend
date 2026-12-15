---
source: tests/unit/scripts/setup/environment-file.test.ts
source_sha256: 347ea982d4a693fb756ff9b914fe546a717cef37986083e81557534aadf3d309
context_sha256: 8685fe125a6109763422a4c935e7738ac202c954f7e15c2a50883d7e472ebf9f
generated_at: 2026-12-14T16:50:58.213832+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/setup/environment-file.test.ts

## Purpose
Unit tests for the pure, text-level half of `npm run setup`: filling placeholder values in an env file's contents and reading values back out. No filesystem access is involved; the header comment notes that the real `.env-example` is covered end to end by a separate `first-run.test.ts`.

## Key elements
- **`describe('fillPlaceholders')`** — verifies that:
  - An exact `KEY=placeholder` line is replaced with the value from the generator callback, and the key is reported in `filled`.
  - A key already set to a real value is left untouched.
  - The function is idempotent: a second pass over its own output changes nothing and `filled` is empty.
  - A line that only contains the placeholder as a substring (e.g. `change-me-but-longer`) is not touched.
  - Several keys are filled independently in one pass. The generator receives the key name, and `filled` preserves order.
- **`describe('generateSecret')`** — the secret contains no `,` (key-ring separator) and no `:` (placeholder-list separator), is at least 32 characters, and differs on every call.
- **`describe('readEnvironmentValue')`** — returns a key's current value, returns `undefined` for a key the file never sets, and returns `undefined` for a commented-out key (`#SECRET=x`) rather than the comment line.

## Relationships
Imports `fillPlaceholders`, `generateSecret` and `readEnvironmentValue` from `scripts/setup/environment-file.ts`, which is the sole module under test.

## Notes
- `fillPlaceholders` takes `(content, [{ key, placeholder }], generator)` and returns `{ content, filled }`. The generator is injected, so tests use deterministic stubs.
- The separator assertions in the `generateSecret` tests indicate that secrets end up in comma/colon-delimited env settings.
