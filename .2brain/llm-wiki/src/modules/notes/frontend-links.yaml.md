---
source: src/modules/notes/frontend-links.yaml
source_sha256: 1536cb2f75a4bbf508be7f9c7ff66cc436265b4ca5fd94bfd0fa550ec40cd6fb
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T12:59:46.435460+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/frontend-links.yaml

## Purpose
A YAML registry of frontend route links for the notes module. It maps a symbolic link name to a URL path template, so callers can refer to a page by name instead of hardcoding the path.

## Key elements
- `links` — top-level map of link names to path templates.
  - `notePublished` — `notes/published/{id}`. This is a published note's public page. The file's comment says anyone can open it, signed in or not. `{id}` is a placeholder for the note's identifier.

## Relationships
None. The dependency graph shows no neighbors, so nothing in the graph references this file or is referenced by it.

## Notes
- The path has no leading slash, so it is relative to whatever base the consuming code uses.
- The `{id}` placeholder must be filled in by the consumer. This file doesn't show how that substitution happens.
