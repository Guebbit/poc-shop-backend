---
source: shared/rules/frontend-links.root.yaml
<<<<<<< HEAD
source_sha256: ae2bcc882fa985244578ecd31f922a20ed3c0e7846e2b36526f410f2ea5209fa
context_sha256: 41c70801c7dba335ee7d310d270b05087b8a5dbc6e74b42e5928961067e8e853
generated_at: 2026-12-14T10:39:48.364614+00:00
=======
generated_at: 2026-12-19T06:10:30.232734+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# shared/rules/frontend-links.root.yaml

## Purpose
<<<<<<< HEAD
Declares the frontend link paths that no single module owns. The backend uses these paths when building links in mail and sitemaps, under the paired frontend's `/<locale>/` prefix. Each path is the frontend's own route, since a path the router doesn't have would be a 404 in the reader's inbox. For that reason the file is also synced to the frontend (`sync:frontend`), and the frontend's tests walk the router against it.

## Key elements
- `links: {}`: the root-owned link rows. It is empty here. Each one can be overridden by an env var under `links:`, and the env var names stay per backend.
- `staticPages`: public pages that take no id, as paths under `/<locale>/`. It currently holds one entry, `''`, which is the home page.
- `staffPages: {}`: staff screens that a work-notice mail points at. It is empty here. `{id}` is filled in by the backend. These rows are not env-overridable, because a staff screen is not a deployment's choice. Every row comes from the module that sends the notice.

## Relationships
- `shared/rules/frontend-links.generated.yaml` is the neighboring generated file. The header comment says rows are declared either in this root file or in per-module link files, which suggests the generated file is where they are combined. The content shown doesn't confirm how it is built.

## Notes
- `{token}` and `{id}` are placeholders that the backend fills in.
- A token travels in the URL fragment (`#token=`). Browsers never send the fragment to a server (RFC 3986 section 3.5).
- Put a row in the module that owns its page, or else in the module that reads it. Only rows no single module owns belong in this root file.
=======
Declares the frontend route paths that the backend embeds in mail and sitemap links, under the paired frontend's `/<locale>/` prefix. It holds only the rows that no single module owns. Each path must be a real frontend route, because a path the router lacks becomes a 404 in the reader's inbox. For that reason the frontend gets this file too (`sync:frontend`), and its tests walk the router against it.

## Key elements
- `links: {}` – Empty here. It maps link names to frontend paths. `{token}` and `{id}` placeholders are filled in by the backend. An env var can still override each entry, and the env var names stay per backend.
- `staticPages` – Public pages that take no id, written as paths under `/<locale>/`. It currently holds one entry, `''`, which is the home page.
- `staffPages: {}` – Empty here. It maps the staff screens a work-notice mail points at, as paths under `/<locale>/`. `{id}` is filled in by the backend.

## Relationships
- `shared/rules/frontend-links.generated.yaml` is the graph neighbor. The header says rows owned by a module are declared in that module's own `frontend-links.yaml`, and this root file holds the rest. The generated file is presumably where these sources are combined, but this file's content does not show how.

## Notes
- A token goes in the URL fragment (`#token=`), which a browser never sends to a server (RFC 3986 section 3.5).
- `staffPages` is not env-overridable, because a staff screen is not a deployment's choice. `links` entries are overridable.
- A row belongs in a module's own `frontend-links.yaml` if that module owns the page. If no module owns the page, the module that reads it declares the row. Only rows that no single module owns go in this root file.
>>>>>>> core
