---
source: docs/.vitepress/config.mts
source_sha256: 31570410540b75f88396ad242ebbed19ca023d9d11e406a85ff79a86c9a4875e
context_sha256: e6eeb531278f2a5010ec9687b8d8bbd443da349e9efe958b337fcc078be30216
generated_at: 2026-12-14T09:56:36.623820+00:00
model: claude-code:claude-sonnet-5-5
---

# docs/.vitepress/config.mts

## Purpose
VitePress configuration for the "Boilerplate Node Backend" docs site (an Express + MongoDB + Mongoose REST boilerplate). It sets site metadata, a local search provider, the top nav, the per-section sidebars, a custom Mermaid fence renderer, and Vite settings that let Mermaid bundle under `docs:dev`.

## Key elements
- **`mermaidAliases`**: maps Mermaid's CommonJS-only helpers (`dayjs/plugin/*.js` and a `cytoscape` UMD dist build) to their ESM builds. The comment says it is the same list the retired `vitepress-plugin-mermaid` carried.
- **Default export (`defineConfig`)**: the site config.
  - `title`, `description`, and `lastUpdated: true`.
  - `markdown.config(md)`: overrides the markdown-it `fence` rule. A fence tagged `mermaid` renders as `<MermaidDiagram code="…" />`, with the content passed through `encodeURIComponent`. Every other fence uses the original renderer, or `self.renderToken` if there is none.
  - `vite.optimizeDeps.include`: pre-bundles `@braintree/sanitize-url`, `dayjs`, `debug`, `cytoscape-cose-bilkent` and `cytoscape`.
  - `vite.resolve.alias`: set to `mermaidAliases`.
  - `themeConfig.search`: `{ provider: 'local' }`.
  - `themeConfig.nav`: Home, Use the Shop, Understand, Build, Modules, Operate, Reference. Each links to `/<section>/start`, except Home, which links to `/`.
  - `themeConfig.sidebar`: hand-written sidebars keyed by path prefix, such as `/use-the-shop/` and `/understand/`. Items are nested, and many parents use `collapsed: true` with child pages. The `/understand/` sidebar is grouped into Start, The shape, Access and Mechanisms, and may have more groups beyond what is visible here.

## Relationships
- Imports `moduleSidebar` and `readCatalog` from `scripts/docs/module-catalog.ts`. The visible part of the file does not show how they are used. Judging by the names, they presumably build the Modules sidebar from a catalog, but that is not confirmed here.

## Notes
- `MermaidDiagram` is not defined in this file. The theme must register it as a component for the fence output to render.
- Nav entries and sidebar prefixes must stay in sync by hand. The nav link targets are `/…/start` pages.
