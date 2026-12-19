---
source: scripts/audit/tier-parity/run-tier-parity.ts
source_sha256: 714b68983bac382fcbdba0845b42b3828b74a47587d3339a0ee8eecb2eca3aca
context_sha256: bf9618bc8517f4e587292ce6eeac8cf49f8e9bbfcb6adc3abf1bdeae4e42c593
generated_at: 2026-12-19T10:37:19.020683+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/tier-parity/run-tier-parity.ts

## Purpose
Command-line entry point for the tier-parity check, run with `npm run audit:tier-parity` from the repo root. It prints the differences between neighbouring tiers that `tier-parity.yaml` does not explain. It is a report, so it exits 0 whatever it finds.

## Key elements
- **Top-level script body**: has no exports. It builds the config path from `process.cwd()` and `scripts/audit/tier-parity/tier-parity.yaml`. It then calls `loadConfig`, passes the result with `process.cwd()` to `tierParity`, passes that result to `formatReport`, and logs the output with `console.log`.
- **Shebang** (`#!/usr/bin/env tsx`): lets the file run directly under `tsx`.

## Relationships
- Imports `formatReport`, `loadConfig` and `tierParity` from `./tier-parity`. That module holds the logic: it loads the config, compares the tiers and formats the report. This file only wires those calls together.

## Notes
- The config path is `process.cwd()`-relative, so the script must be run from the repo root. It avoids `__dirname` and `import.meta` because each exists in only one of CommonJS and ESM. This lets the file stay byte-identical in a CommonJS repo and an ESM repo.
- A finding never changes the exit code. Only git's own error stops the script, for example when a tier's branch is missing in the local repo.
