---
source: scripts/audit/tier-parity/run-tier-parity.ts
source_sha256: 714b68983bac382fcbdba0845b42b3828b74a47587d3339a0ee8eecb2eca3aca
context_sha256: bf9618bc8517f4e587292ce6eeac8cf49f8e9bbfcb6adc3abf1bdeae4e42c593
generated_at: 2026-12-15T05:55:18.371014+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/tier-parity/run-tier-parity.ts

## Purpose
Command-line entry point for the tier-parity check, run with `npm run audit:tier-parity` from the repo root. It prints the differences between neighbouring tiers that `tier-parity.yaml` does not explain. It is a report, so it exits 0 whatever it finds.

## Key elements
- Shebang `#!/usr/bin/env tsx`, so the file runs directly under `tsx`.
- A single top-level statement that does the whole job:
  1. `loadConfig` reads `scripts/audit/tier-parity/tier-parity.yaml`. The path is built from `process.cwd()`.
  2. `tierParity(process.cwd(), config)` computes the differences.
  3. `formatReport` turns the result into text, which goes to `console.log`.
- It defines and exports nothing.

## Relationships
- Imports `formatReport`, `loadConfig` and `tierParity` from `./tier-parity`. That module holds all the logic, and this file only wires the three calls together and prints the result.

## Notes
- Paths come from `process.cwd()`, not `__dirname` or `import.meta`. The file is byte-identical in a CommonJS repo and an ESM repo, and each of those two constructs exists in only one of them. Run it from the repo root or the config path won't resolve.
- Exit 0 is intentional. The only thing that stops it is git's own error, for example when a tier's branch is missing in the local repo.
