---
source: scripts/pairing/spec-identity.ts
source_sha256: 12aee8162a41339152e60239371d82b4c58e9f3a36bb8f2fc2917c231b54bbab
context_sha256: 98d78408a0ce35f595ac52f37a019efcbbc4c0f58306bfd40611aaf21ab7f825
generated_at: 2026-12-14T10:29:06.171994+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/pairing/spec-identity.ts

## Purpose
Implements the cross-repo contract check. A set of files (OpenAPI/AsyncAPI specs, generated YAML, demo TLS certs) must be byte-for-byte identical in this backend repo and the paired frontend. The file holds the shared-file list and compares sha256 hashes of each pair. It tests IDENTITY, not semantic equivalence, so a key-order difference still counts as a fork. The frontend carries a near-copy of this file (different `THIS_REPO`, plus a `fingerprint` export).

## Key elements
- `RepoRole` — `'backend' | 'frontend'`.
- `SharedFile` — one shared file with a `backend` path and a `frontend` path. Two paths are needed because the locations can differ.
- `THIS_REPO` — `'backend'`. This is the one value that differs from the frontend's copy.
- `siblingRole(role)` — returns the opposite role.
- `SHARED_FILES` — the list of pairs that must match:
  - `openapi.yaml`
  - the public half of the async contract, which the frontend receives as its own `asyncapi.yaml`
  - authorization keys
  - frontend links
  - cookies
  - the three webhook-sink TLS PEM files
- `SpecComparisonStatus` / `SpecComparison` — the per-file result: `file`, `siblingFile`, optional `ours`/`theirs` hashes, and a status of `match`, `drift`, `missing-here` or `missing-there`.
- `hashFile(path)` — sha256 hex digest of a file.
- `compareSharedFiles(siblingRoot, here?, role?)` — compares every shared file against the sibling checkout. `here` defaults to `process.cwd()` and `role` to `THIS_REPO`. It never throws on a missing file and reports a status instead.
- `sharedFileProblems(comparisons)` — filters out the `match` results.
- `formatSharedFileProblems(comparisons, siblingRoot)` — builds the human-readable failure message. It returns `''` when there are no problems. The message includes remediation steps: `npm run contracts:bundle`, `npm run sync:frontend`, then `npm run gen:api && npm run gen:asyncapi`.

## Relationships
- `check-spec-identity.ts` and `sync-to-frontend.ts` sit next to this file in `scripts/pairing/`. The check script is the natural consumer of `compareSharedFiles` and the formatter. The sync script is the `sync:frontend` copy step that the failure message points to. The `SHARED_FILES` comment says `sync:frontend` applies the "backend is right" rule.
- `tests/unit/scripts/pairing/spec-identity.test.ts` is the unit test for this module.
- `tests/cross-cutting/contract-bundles.test.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts` are graph neighbors. Nothing in this file shows how they use it.

## Notes
- Membership rule is NECESSITY: a fork would break something silently. Every entry is produced in the backend and copied to the frontend, so the backend copy is always the source of truth.
- Deliberately excluded:
  - the generated asyncapi types file, an output of inputs that are already compared. The two sides are not meant to match, and it is gitignored.
  - The `contract.<tool>.*` collections, which are generated from `openapi.yaml`.
- A missing file is a status, not an exception. If everything is `missing-there`, the sibling checkout is probably in the wrong place. If only one file is, it was probably deleted.
- Hashing uses sha256 instead of md5 so that checksums pasted into issues don't invite questions about a deprecated digest.
- When a file is added to `SHARED_FILES` here, the same entry must be copied to the frontend's list.
