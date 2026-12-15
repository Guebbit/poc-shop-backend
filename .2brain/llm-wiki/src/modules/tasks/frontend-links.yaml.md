---
source: src/modules/tasks/frontend-links.yaml
source_sha256: 667a3825dd6be0e3305d99df7c22374068a2e4d348097bd42d89a72de708f938
context_sha256: ac5f1271228eda85c586ff402771742b49f0038ad25c4290f28e42c82e41fa42
generated_at: 2026-12-14T14:23:06.288957+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/frontend-links.yaml

## Purpose
Declarative configuration listing the frontend routes associated with the tasks module: public static pages and staff-facing page URL templates for linked entities.

## Key elements
- `staticPages`: list of static page slugs. Currently only `contact`.
- `staffPages`: map of entity type to staff page path template, where `{id}` is a placeholder for the entity's identifier:
  - `user`: `users/{id}`
  - `task`: `tasks/{id}`

## Relationships
- Neighbor `src/modules/users/module.ts` belongs to the users module. The `user: users/{id}` entry points at a users-related staff page, so the two are conceptually related. The file content does not show how, or whether, the module loads this YAML.

## Notes
- Paths are relative (no leading slash), and `{id}` substitution is presumably done by whatever code consumes the file. That code is not visible here.
