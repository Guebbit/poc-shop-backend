---
source: src/modules/products/frontend-links.yaml
source_sha256: 0d75dbaf9fdfaed91d60039210900917e9a425049279bd51f29fe1891806f1fc
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T13:50:38.036598+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/frontend-links.yaml

## Purpose
A small YAML configuration for the products module. It declares the frontend URL patterns for product pages and lists the module's static pages.

## Key elements
- `links.product`: the URL template `products/{id}`, where `{id}` is a placeholder for a product identifier.
- `staticPages`: a list with one entry, `products`.

## Relationships
The dependency graph shows no neighbors. The file is plain configuration, so any consumer would read it by key. The file itself doesn't show which code does that.

## Notes
- The `{id}` placeholder syntax and the `products` entry in `staticPages` are the only conventions visible here. The file doesn't say how they are interpreted.
- The `links` key maps a name (`product`) to a path with no leading slash.
