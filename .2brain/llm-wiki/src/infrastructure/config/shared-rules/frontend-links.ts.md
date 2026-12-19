---
source: src/infrastructure/config/shared-rules/frontend-links.ts
source_sha256: 6875ad3d0f49e521e42aa8be9985c4557c05a213cd345543571d41fdac3b6aad
context_sha256: 2c05a335bb5fa181b357c5715924b20c3457ebad330588db4249a0b684602b0b
generated_at: 2026-12-19T10:58:44.267317+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/frontend-links.ts

## Purpose
Defines the zod schema for `shared/rules/frontend-links.generated.yaml`. That file lists the frontend paths that mails link to (and a sitemap, where the `sitemap` module exists), the staff screens that work-notice mails point at, and the public pages that take no id. The YAML is assembled from a root file plus one `frontend-links.yaml` per module, so which rows exist depends on which modules are present.

## Key elements
- `linkTemplate`: a zod string with a minimum length of 1. It is a non-empty path template.
- `frontendLinksSchema`: a strict object (unknown keys are rejected) with three fields:
  - `links`: a record of string to `linkTemplate`. It holds one path template per kind of link, under the frontend's `/<locale>/`.
  - `staffPages`: a record of string to `linkTemplate`. It holds the staff screens a work-notice mail links to, also under `/<locale>/`.
  - `staticPages`: an array of strings for public pages that take no id. The empty string is the home page.

## Relationships
- `src/infrastructure/config/shared-rules/registry.ts` sits in the same shared-rules folder and is a graph neighbor. The file content does not show how the two interact.
- `src/infrastructure/http/frontend-link.ts` reads these rows. Its `ownLinkRows` function checks the rows that belong to each module, because the schema leaves the key sets open.
- Module files appear as graph neighbors: the `config.ts` files of `account`, `orders`, `products` and `users`, `src/modules/notes/sitemap.ts`, the `staff-routing.ts` files of `notifications` and `shop-tasks`, `src/modules/tasks/staff-pages.ts`, the `account-tasks` and `shop-tasks` task services, and `src/modules/zammad/services/handover.ts`. They are presumably the modules that contribute or consume link rows. The file itself does not name them.
- `tests/unit/infrastructure/http/frontend-link.test.ts` is a related unit test for `frontend-link.ts`.

## Notes
- The `links`, `staffPages` and `staticPages` lists are open, so this schema does not fix which keys exist. The module that reads a row validates it.
- The file may only use relative imports, because of how `src/infrastructure/config/shared-rules/load.ts` loads it.
