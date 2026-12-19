---
source: scripts/audit/code-shape/large-by-design.yaml
source_sha256: 9d1a37c6bf7776c5f070fccfbcc136f1b237a394320a3d7bb5c8edab0cf098c9
context_sha256: a0cf745376b3f855a25c9664860311050c69fbad7f4e5201c604f948943b26a7
generated_at: 2026-12-19T10:36:53.323711+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/code-shape/large-by-design.yaml

## Purpose
An allowlist of files that the code-shape audit's Large Class step skips because they are large on purpose. Each entry names a repo-relative path and the reason one job needs that many lines. Currently the list is empty.

## Key elements
- `files`: a YAML list, currently `[]`. Each entry is a repo-relative path plus the reason the file needs its size. The file's comments describe the entry contents but don't define a field schema.

## Relationships
- `scripts/audit/code-shape/SKILL.md` is the sibling audit skill. Its Large Class step is the one that skips the files listed here.

## Notes
- Add an entry only after the audit has named the file's jobs and found just one. A file that is merely big shouldn't be listed.
- The reason should explain why a single job needs that many lines.
