---
source: src/modules/site/frontend-links.yaml
source_sha256: f25d7eae0cdc8dfc2051064f0d73661d9272944f07868ee09bb9648bc5cca2a0
context_sha256: ac5f1271228eda85c586ff402771742b49f0038ad25c4290f28e42c82e41fa42
generated_at: 2026-12-19T12:12:20.003172+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/frontend-links.yaml

## Purpose
Declares the `site` module's frontend link targets and its list of static pages. It lets other modules, such as `users`, refer to site pages by a named link instead of hard-coding paths.

## Key elements
- `links`: a map of link names to targets. It currently has one entry, `privacy: privacy`. A comment in the file says this is the privacy notice, which is a `site` page, and that `users`' mails link to it.
- `staticPages`: a list of the static pages the site module provides. The entries are `privacy` and `legal`.

## Relationships
- `src/modules/users/module.ts` is the graph neighbor. The file's comment says `users`' mails link to the `privacy` page. The YAML does not show how `module.ts` reads or uses this file.

## Notes
- `legal` is listed in `staticPages` but has no entry in `links`. Only `privacy` is exposed as a named link.
- The `privacy` link name and the `privacy` static page share a name. The file does not say whether they are matched by name.
