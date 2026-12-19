---
source: src/modules/tasks/frontend-links.yaml
source_sha256: 25779a9ff7067248b03105fbac9500e3279af55c62443f84e3d55e618c393a2c
context_sha256: 64cd9dc17d47472db384effbef01a44e749d12703bb89c2feed5d422b99a7110
generated_at: 2026-12-19T12:14:47.020680+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/frontend-links.yaml

## Purpose
Declares the frontend routes the tasks module exposes: one static page and one staff-only page. It is a small config file that maps the module's pages to URL paths.

## Key elements
- `staticPages`: list of static page names. It currently holds one entry, `contact`.
- `staffPages`: map of page keys to path templates. It currently holds `task: tasks/{id}`, a task detail page. `{id}` is a path parameter placeholder.

## Relationships
- `src/modules/users/frontend-links.yaml` is the users module's equivalent file. The two files appear to be sibling per-module link declarations.
- `src/modules/tasks/openapi.yaml` is the tasks module's API spec. Both files belong to the same module. The content shown doesn't reference it directly.

## Notes
- The `{id}` placeholder must be filled in by whatever consumes this file. The file doesn't say how.
- The file doesn't define how `staticPages` and `staffPages` are consumed, or how staff access is enforced.
