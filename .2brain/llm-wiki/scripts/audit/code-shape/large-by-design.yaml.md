---
source: scripts/audit/code-shape/large-by-design.yaml
source_sha256: 9d1a37c6bf7776c5f070fccfbcc136f1b237a394320a3d7bb5c8edab0cf098c9
<<<<<<< HEAD
context_sha256: a0cf745376b3f855a25c9664860311050c69fbad7f4e5201c604f948943b26a7
generated_at: 2026-12-14T10:12:09.149327+00:00
=======
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T06:01:15.505391+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/audit/code-shape/large-by-design.yaml

## Purpose
<<<<<<< HEAD
An allowlist of files that the code-shape audit's Large Class step should skip because they are large on purpose. Each entry is a repo-relative path plus the reason one job needs that many lines. It currently has no entries.

## Key elements
- `files`: a list of entries (path and reason). It is currently the empty list `[]`.

## Relationships
- `scripts/audit/code-shape/SKILL.md` is the code-shape audit skill. Its Large Class step is the one that skips the files listed here.

## Notes
- Add an entry only after the audit has named the file's jobs and found that the file has just one.
- Each entry should include its justification, not only the path.
=======
An allowlist of files that are intentionally large. The code-shape audit's Large Class step skips every file listed here. The header comment sets the rule for adding entries: add one only after the audit has named the file's jobs and found a single one.

## Key elements
- `files`: a list of entries, currently empty (`files: []`). Per the header comment, each entry is a repo-relative path plus the reason one job needs that many lines.

## Relationships
None. The graph shows no neighbors. The comment says the Large Class step of the code-shape audit reads this file, but the audit's code isn't visible here.

## Notes
- No files are exempt yet.
- Entries need a written justification, not just a path. They should come from an audit finding, not be added up front to silence the audit.
>>>>>>> core
