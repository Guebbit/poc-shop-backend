---
source: scripts/audit/tier-parity/run-tier-parity.ts
generated_at: 2026-12-14T10:12:49.882006+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/tier-parity/run-tier-parity.ts

## Purpose
Command-line entry point for the tier-parity check, run via `npm run audit:tier-parity` from the repo root. It prints the differences between neighbouring tiers that the tier-parity config does not explain. It is a report only: it exits 0 whatever it finds.

## Key elements
- Single top-level statement: loads the config, runs the check, formats the result and logs it with `console.log`.
- `loadConfig(...)`: reads the config file at `scripts/audit/tier-parity/tier-parity.yaml`, a path built from `process.cwd()`.
- `tierParity(process.cwd(), config)`: runs the comparison, using the current directory as the repo root.
- `formatReport(...)`: turns the result into the text that is printed.
- Has no exports of its own. It is a `tsx` script (`#!/usr/bin/env tsx`).

## Relationships
- Imports `formatReport`, `loadConfig` and `tierParity` from `./tier-parity` (`scripts/audit/tier-parity/tier-parity.ts`), which holds all the logic. This file only wires them together.

## Notes
- The config path uses `process.cwd()` rather than `__dirname` or `import.meta`. The file is byte-identical in a CommonJS repo and an ESM repo, and each of those constructs exists in only one of the two. The script therefore has to be run from the repo root.
- The exit code stays 0 even when differences are found. Only git's own error stops the script, for example when a tier's branch is missing locally.
