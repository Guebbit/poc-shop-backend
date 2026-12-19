---
source: shared/rules/frontend-links.root.yaml
generated_at: 2026-12-19T10:50:48.627144+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/frontend-links.root.yaml

## Purpose
Declares the frontend route paths that the backend embeds in mail and sitemap links, under the paired frontend's `/<locale>/` prefix. It holds the rows that no single module owns. Each path must be a real frontend route, because a path the router lacks becomes a 404 in the reader's inbox. For that reason the file is also synced to the frontend (`sync:frontend`), and the frontend's tests walk the router against it.

## Key elements
- `links: {}`: the map of link path templates. It is empty here. Values use `{token}` and `{id}` placeholders, which the backend fills in. An env var can still override each entry under `links:`, and the env var names stay per backend.
- `staticPages`: a list of public pages that take no id, given as paths under `/<locale>/`. It currently contains one entry, `''`, which is the home page.
- `staffPages: {}`: the map of staff screens that a work-notice mail points at, as paths under `/<locale>/`. `{id}` is filled in by the backend. It is empty here.

## Relationships
- `shared/rules/frontend-links.generated.yaml` is the neighbor in the dependency graph. The header says a row is declared either by the module that owns its page or by the module that reads it, in that module's own `frontend-links.yaml`. Rows that no single module owns are declared in this root file. The generated file is presumably the combined result of these sources, but this file does not show that.

## Notes
- A token travels in the URL fragment (`#token=`). Browsers never send the fragment to a server (RFC 3986 section 3.5).
- `staffPages` cannot be overridden by env vars, because a staff screen is not a deployment's choice. `links` entries can be.
- `links` and `staffPages` are empty here, so the only row this file currently declares is the home page in `staticPages`.
