---
source: scripts/pairing/spec-identity.ts
source_sha256: 12aee8162a41339152e60239371d82b4c58e9f3a36bb8f2fc2917c231b54bbab
context_sha256: 98d78408a0ce35f595ac52f37a019efcbbc4c0f58306bfd40611aaf21ab7f825
generated_at: 2026-12-19T10:44:05.632406+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/pairing/spec-identity.ts

## Purpose
Implements the cross-repo contract check. A set of files must be byte-for-byte identical in this backend repo and the paired frontend, because codegen on both sides reads them. A one-line edit on one side would otherwise fork what both believe they share, and neither CI would notice. The check tests identity (sha256 of file bytes), not semantic equivalence. The frontend carries a near-copy of this file. `THIS_REPO` differs there, and the frontend's copy also exports a `fingerprint` that this repo doesn't have.

## Key elements
- `RepoRole` (`'backend' | 'frontend'`) and `THIS_REPO` (`'backend'` here). `siblingRole(role)` returns the other side.
- `SharedFile` is `{ backend, frontend }`, two paths per file because identity doesn't imply a shared location.
- `SHARED_FILES` is the list of files that must match. Membership rule: a fork would break something silently, and the file is produced in the backend and copied to the frontend. Entries:
  - `openapi.yaml`
  - the public half of the async contract, which lands in the frontend as `asyncapi.yaml`
  - the authorization-keys YAML
  - the frontend-links YAML
  - the cookies YAML
  - the three webhook-sink TLS files (CA, cert, key)
- `SpecComparisonStatus` (`'match' | 'drift' | 'missing-here' | 'missing-there'`) and `SpecComparison` (`file`, `siblingFile`, optional `ours`/`theirs` hashes, `status`).
- `hashFile(path)` returns the sha256 hex digest of a file.
- `compareSharedFiles(siblingRoot, here = process.cwd(), role = THIS_REPO)` compares every shared file against the sibling checkout and returns one `SpecComparison` each.
- `sharedFileProblems(comparisons)` filters out the `match` results.
- `formatSharedFileProblems(comparisons, siblingRoot)` renders the problems as a human-readable message. It returns `''` when nothing is wrong, so callers can branch on truthiness.

## Relationships
The graph neighbors are the consumers of this module. Beyond the file contents, only the filenames and the message text support the following:
- `check-spec-identity.ts` and `sync-to-frontend.ts` sit in the same pairing directory. The remediation message names `npm run sync:frontend` as the command that copies files across.
- `tests/unit/scripts/pairing/spec-identity.test.ts` is the module's unit test.
- `tests/cross-cutting/contract-bundles.test.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` also depend on it. The file doesn't show how.

## Notes
- `compareSharedFiles` never throws on missing files. It reports `missing-here` or `missing-there` instead, so "sibling checkout not found" (every entry `missing-there`) can be told apart from "one file deleted" (a single entry).
- The `role` and `here` parameters let `compareSharedFiles` be run from either side's perspective, for example in tests.
- Every shared file is produced in the backend, so the remediation text is always "rebuild and sync from the backend". The message prescribes `npm run contracts:bundle`, then `npm run sync:frontend`, then `npm run gen:api && npm run gen:asyncapi` in each repo.
- Deliberately excluded:
  - The generated asyncapi types file under `src/types`, an output whose inputs are already compared. This repo's version carries queue payloads, so the two aren't meant to match. It is also gitignored.
  - The `contract.<tool>.*` collections, which are generated from `openapi.yaml`.
- Adding a shared file means editing the list here and in the frontend's copy. The module's docs point to a pairing-and-ports page under `docs/build` for the reasoning behind the membership rule.
