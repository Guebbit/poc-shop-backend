---
source: src/modules/site/frontend-links.yaml
source_sha256: f25d7eae0cdc8dfc2051064f0d73661d9272944f07868ee09bb9648bc5cca2a0
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T14:15:09.782377+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/frontend-links.yaml

## Purpose
A small YAML configuration for the `site` module's frontend. It declares named links that other modules can reference and lists the static pages the site serves.

## Key elements
- `links.privacy` (`privacy`): the target for the privacy notice link. A comment in the file says this is `site`'s page and that `users`' mails link to it.
- `staticPages`: the list of static pages, currently `privacy` and `legal`.

## Relationships
No graph neighbors. The only cross-module relationship is stated in the file's comment: mails from the `users` module link to the privacy page. The file does not show how that link is consumed.

## Notes
- `privacy` appears in both `links` and `staticPages`. `legal` is listed as a static page but has no entry under `links`.
- Indentation is 4 spaces.
