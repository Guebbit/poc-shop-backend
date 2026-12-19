---
source: src/modules/notes/frontend-links.yaml
source_sha256: 1536cb2f75a4bbf508be7f9c7ff66cc436265b4ca5fd94bfd0fa550ec40cd6fb
context_sha256: bde8995ce7560ee5e8ac1358960b4b35c7e65287dd6d734646bb983d50dba316
generated_at: 2026-12-19T11:36:06.277077+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/frontend-links.yaml

## Purpose
Declares named frontend links for the notes module. It maps a symbolic link name to a frontend route template, so other code can refer to pages by name instead of hardcoding paths.

## Key elements
- `links` — top-level map of link name to path template.
  - `notePublished: notes/published/{id}` — the public page of a published note. `{id}` is a placeholder for the note's identifier. A comment in the file says anyone may open this page, signed in or not.

## Relationships
- Sits alongside `src/modules/notes/openapi.yaml` in the same module. The file content shows no explicit reference between them. The link is only that both describe the notes module's externally visible surface.

## Notes
- The path has no leading slash and is relative.
- The `{id}` placeholder must be filled in by whatever consumes this file. The file doesn't say how.
