---
source: scripts/docs/module-catalog.ts
source_sha256: a65d6b20c715061299cb7a391c9c45f7195a1e2a2e6f3641114a20d060389aca
context_sha256: 03e1c9b4035b581a007b6009271d10c62a0a0f64bcdf4caab08150151387efb9
generated_at: 2026-12-14T10:23:43.445218+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/module-catalog.ts

## Purpose
Builds the "module catalogue": each module's place in the docs, derived from its `module.yaml` descriptor (tier, subdomain, summary) and the Markdown pages beside it. It feeds two consumers that would otherwise be hand-maintained lists: the "Every module" block of `docs/modules/start.md` and the `/modules/` sidebar in `docs/.vitepress/config.mts`. A new module shows up in the right place just by declaring a tier and summary.

## Key elements
- `CatalogEntry` / `CatalogPage`: the shape of one module (name, tier, subdomain, summary, deeper pages) and one deeper page (`stem`, `title`).
- `readCatalog(modulesRoot, pagesRoot)`: the only disk-reading function. It reads all descriptors, lists `*.md` stems in `pagesRoot` (empty if the directory is missing), and returns one entry per module, with pages attached via `pageOwner`. Page titles come from each page's first `# ` heading, falling back to the stem.
- `pageOwner(stem, names)`: returns the module that owns a page stem. It picks the longest module name that the stem starts with, followed by `-`. It returns `undefined` if the stem is itself a module name or matches no module.
- `renderModuleList(entries)`: renders Markdown with one `###` section per tier (heading, blurb, then a bullet per module). Each bullet has a link, the summary, and optional "Deeper:" links. Empty tiers are skipped.
- `moduleSidebar(entries)`: returns `SidebarSection[]`: an "Overview" section linking `/modules/start`, then one non-collapsed section per non-empty tier. Each module is an item, with its deeper pages as child items.
- `SidebarItem` / `SidebarSection`: types for the VitePress sidebar output.
- `TIER_HEADINGS` (private): the tier order and wording: `empty`, `core`, `shop`.

## Relationships
- `module-descriptor.ts`: supplies `readAllModuleDescriptors`, `tierOf`, and the `ModuleDescriptor` and `Tier` types.
- `docs/.vitepress/config.mts`: consumes the catalogue to build the `/modules/` sidebar. It is described as a consumer in the module doc comment.
- `generate-module-graph.ts`: a sibling script in `scripts/docs`. The visible code does not show how the two interact.
- `tests/unit/scripts/docs/module-catalog.test.ts`: tests this file. The doc comment says the pure functions can be driven with a virtual module list.
- `tests/unit/scripts/modules/new-module-needs-nothing.test.ts`: a related test, matching the file's goal that a new module needs only a tier and summary.

## Notes
- Everything except `readCatalog` is pure, so rendering can be tested without a filesystem.
- Page ownership relies on the `<module>-<topic>.md` naming convention. A stem that exactly matches a module name is that module's own page and is never treated as a deeper page (e.g. `api-keys.md` belongs to `api-keys`, not to a module `api`).
- `readCatalog` output follows the order of the descriptors. `renderModuleList` and `moduleSidebar` re-sort each tier alphabetically with `localeCompare`.
- The `empty` tier is listed first and the `shop` blurb states that nothing in the core may depend on the shop.
- Output of `renderModuleList` has no surrounding markers, so the caller inserts it into `start.md`.
