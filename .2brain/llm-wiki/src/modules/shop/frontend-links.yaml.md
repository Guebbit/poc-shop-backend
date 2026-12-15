---
source: src/modules/shop/frontend-links.yaml
source_sha256: 69e05d307fd1518ece07c6548127542aac9d6229029a3c387f7f25fc764497f4
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T14:14:16.865559+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop/frontend-links.yaml

## Purpose
A small YAML configuration file for the shop module. It declares a list of static pages that the frontend links to.

## Key elements
- `staticPages`: a list of page identifiers. It currently contains `about` and `faq`.

## Relationships
No graph neighbors are recorded. Nothing in the dependency graph references this file or is referenced by it. Any consumer of `staticPages` is not visible from the file itself.

## Notes
- The entries are bare slugs, not full URLs or paths. This file does not show how they are resolved into links.
- To add or remove a static page link, edit this list.
