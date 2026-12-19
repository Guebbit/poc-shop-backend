---
source: src/modules/users/frontend-links.yaml
source_sha256: 6a11ee26cac70922edba79a609d8e8e8309ac11f76443a6855cda719d676a92e
context_sha256: 35655fa878f64f04bbf998ccab909673aec58ed1fba847ce76b71f086233a44f
generated_at: 2026-12-19T12:22:15.167467+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/frontend-links.yaml

## Purpose
Declares frontend route templates for the users module. Other parts of the system, such as to-dos, tickets and mails, use it to link staff to a person's page.

## Key elements
- `staffPages` — top-level map of named staff-facing page links.
  - `user` — the route template `users/{id}`. It points to the staff screen of one account. `{id}` is a placeholder for the account's identifier.

## Relationships
- `src/modules/tasks/frontend-links.yaml` is a neighbor in the dependency graph. The visible content doesn't show any reference between the two files, so no direct interaction can be described from here.

## Notes
- The path has no leading slash and no base URL. Whatever consumes it has to resolve it against the frontend's root.
- Per the inline comment, this entry is for items that "point staff at a person". The key name `user` is what a consumer would use to look it up.
