---
source: tests/unit/scripts/docs/audit-citations.test.ts
source_sha256: 163ac4a2e1ce15d857b9bb6e6a279d8e03fc9d6c3257b1defff5fd1d53da2ce6
context_sha256: 4493f3630716e6b8a9ad82a3437e0a760bddeb572c303183a8eef15eafed1231
generated_at: 2026-12-14T16:42:45.572076+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/docs/audit-citations.test.ts

## Purpose
Unit tests for `scripts/docs/audit-citations.ts`, which checks that file paths cited by audit skills (Markdown) and registries (YAML) actually exist in the tier that carries them. The tests pin down which citations are counted, which are skipped, and how dead ones are reported.

## Key elements
- **`context` fixture**: a fake tier with an alias (`@modules/` → `src/modules/`), roots `src`/`docs`, an `own` set of files (`src/kernel/registry.ts`, the `notes` module and its `model.ts`, each in several suffix spellings), a `peer` set for the paired frontend (a single app entry file, in several suffix spellings), and `peerDirectory: 'boilerplate-vue-frontend'`.
- **`deadAuditCitations` tests**, grouped as:
  - General: brace-set expansion (`{registry,gone}.ts` counts as 2 citations); the tier-parity registry (under `scripts/audit/tier-parity/`) is not read.
  - **markdown**: only inline code spans are read, not fenced blocks. A live path is counted and a dead one is reported as `file: path`. Paths resolve by suffix. A bare name, glob, URL, HTTP route, or flag claims nothing. `path:line` and `path#anchor` locators check the file part. Paths prefixed with the frontend directory resolve in the peer set and are reported as `frontend <path>`; they are skipped if there is no peer checkout (`peer: undefined`).
  - **yaml**: every token is read, and tokens under a `frontend:` block resolve in the peer. Without a peer, that block is left unchecked and the rest is checked as before.
  - **a module this tier lacks**: a path under a missing module is skipped when its line says "on a tier that has the `<module>` module". The backticks are optional, so it also works in a YAML comment. It is still reported if the line does not say so, or names a different module. A module the tier does have is still checked. For frontend modules, the check looks in the peer.
- **`belowAuditFloor(files, citations)` tests**: returns `true` if either count is 0 (e.g. `(19, 0)`, `(0, 559)`). `(19, 559)`, the smallest tier's counts, returns `false`.
- Empty input yields `{ citations: 0, dead: [] }`.

## Relationships
Imports `deadAuditCitations` and `belowAuditFloor` from `scripts/docs/audit-citations.ts` and exercises them only through the pure inputs given here (`{ path, text }` file lists and a context object). No file system access is involved.

## Notes
- The result shape is `{ citations: number, dead: string[] }`. Dead entries are prefixed with the citing file's path, and with `frontend ` when the path was checked in the peer.
- The floor values in the `belowAuditFloor` tests (19 files, 559 citations) appear to mirror the smallest real tier. The numbers may need updating if that tier shrinks.
