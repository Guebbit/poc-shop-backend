---
source: docs/.vitepress/config.mts
source_sha256: 963c7aa3250a31291e671ff145dc1f4e5132265fa3b669bb272a933ac531169d
context_sha256: e6eeb531278f2a5010ec9687b8d8bbd443da349e9efe958b337fcc078be30216
generated_at: 2026-12-19T10:30:09.492732+00:00
model: claude-code:claude-sonnet-5-5
---

# docs/.vitepress/config.mts

## Purpose

This is the VitePress configuration for the "Boilerplate Node Backend" docs site, which documents the Express + MongoDB + Mongoose REST boilerplate. It sets the site metadata, a custom Mermaid rendering rule, Vite bundling tweaks, local search, the top nav, and the sidebars.

## Key elements

- **`mermaidAliases`**: Vite `resolve.alias` map. It points Mermaid's CommonJS-only helpers (the `dayjs/plugin/*` files and a `cytoscape` UMD build) at their ESM builds so `docs:dev` can bundle them. The comment says it is the same list the retired `vitepress-plugin-mermaid` carried.
- **Default export (`defineConfig({...})`)**: the site config.
  - `title` and `description`, with `lastUpdated: true`.
  - `markdown.config(md)`: overrides the markdown-it `fence` rule. A ```` ```mermaid ```` fence renders as `<MermaidDiagram code="…" />`, with the content passed through `encodeURIComponent`. Every other fence goes to the original renderer, or to `self.renderToken` if there is none.
  - `vite.optimizeDeps.include`: pre-bundles `@braintree/sanitize-url`, `dayjs`, `debug`, `cytoscape-cose-bilkent` and `cytoscape`.
  - `vite.resolve.alias`: set to `mermaidAliases`.
  - `themeConfig.search`: uses the `local` provider.
  - `themeConfig.nav`: Home, Use the Shop, Understand, Build, Modules, Operate and Reference. Each section links to its `/<section>/start` page, and Home links to `/`.
  - `themeConfig.sidebar`: per-section sidebars keyed by path prefix, such as `/use-the-shop/` and `/understand/`. They are hand-written, with grouped items, nested items and `collapsed: true` on some groups. The visible part covers the Use the Shop and Understand sidebars. Understand is grouped into "Start", "The shape", "Access" and "Mechanisms".

## Relationships

- Imports `moduleSidebar` and `readCatalog` from `scripts/docs/module-catalog.ts`. Presumably these build the sidebar for the Modules section from a module catalog. The visible part of the file doesn't show how they are used.
- The `MermaidDiagram` component that the fence rule emits must be registered elsewhere in the theme. It is not defined in this file.

## Notes

- Sidebar entries are plain string paths. A page that is added, renamed or moved needs a matching sidebar entry, or it won't appear in the navigation.
- The Mermaid fence rule replaces the plugin approach. The `vitepress-plugin-mermaid` dependency was retired, so the aliases and `optimizeDeps` entries here are what keep Mermaid working in dev.
