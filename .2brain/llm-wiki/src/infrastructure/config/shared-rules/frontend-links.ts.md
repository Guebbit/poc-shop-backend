---
source: src/infrastructure/config/shared-rules/frontend-links.ts
source_sha256: 6875ad3d0f49e521e42aa8be9985c4557c05a213cd345543571d41fdac3b6aad
context_sha256: 93c7ee72b068877380f7b6d6ef91d4bfafb3ee4551ef49e16158e315e9cd8037
generated_at: 2026-12-14T10:54:22.014300+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/frontend-links.ts

## Purpose
Defines the zod schema for `shared/rules/frontend-links.generated.yaml`. That file lists the frontend paths that mails link to (and a sitemap, where the `sitemap` module exists), the staff screens that work-notice mails point at, and the public pages that take no id. The YAML is assembled from a root file plus one `frontend-links.yaml` per module, so the set of rows depends on which modules are present.

## Key elements
- `linkTemplate`: a non-empty string (`z.string().min(1)`) used as a path template.
- `frontendLinksSchema`: a strict object (unknown keys are rejected) with three fields:
  - `links`: a record of link kind to path template, under the frontend's `/<locale>/`.
  - `staffPages`: a record of name to path template for the staff screens a work-notice mail links to, also under `/<locale>/`.
  - `staticPages`: an array of strings for public pages that take no id. The empty string is the home page.

## Relationships
- `src/infrastructure/http/frontend-link.ts` reads the rows. Its `ownLinkRows` function is where each module checks the rows it owns.
- `src/infrastructure/config/shared-rules/registry.ts` is in the same shared-rules directory. Presumably it registers this schema, but the file itself doesn't show that.
- Modules that depend on the schema: `src/modules/account/config.ts`, `src/modules/orders/config.ts`, `src/modules/products/config.ts`, `src/modules/users/config.ts`, `src/modules/notes/sitemap.ts`, `src/modules/notifications/staff-routing.ts`, `src/modules/shop-tasks/services/tasks.ts`, `src/modules/shop-tasks/staff-routing.ts`, `src/modules/tasks/staff-pages.ts` and `src/modules/zammad/services/handover.ts`. They link to the frontend or provide staff pages through these rows.
- `tests/unit/infrastructure/http/frontend-link.test.ts` tests the link-building behavior.

## Notes
- The `links` and `staffPages` records are open (`z.record(z.string(), ...)`). The schema does not fix their keys. The module that reads a row is responsible for checking it.
- The file uses relative imports only, because of a constraint documented in `src/infrastructure/config/shared-rules/load.ts`.
