---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: docs/
files: 81
updated: 2026-12-19T12:52:39.393413+00:00
---

# docs/

## Purpose

`docs/` holds the documentation site for the "Boilerplate Node Backend" (an Express + MongoDB + Mongoose REST boilerplate). It is built with VitePress. Most of the content is Markdown, split into topic folders such as `build/` and `operate/`. A small VitePress layer adds Mermaid diagram support.

## Key parts

- **`.vitepress/config.mts`**: The site configuration. It sets site metadata, a custom Mermaid rendering rule, Vite bundling tweaks, local search, the top nav and the sidebars.
- **`.vitepress/theme/`**: The theme layer.
  - `index.ts` extends the default VitePress theme. It registers `MermaidDiagram` globally and adds click-to-zoom, which opens an enlarged copy of a diagram in a full-screen overlay.
  - `MermaidDiagram.vue` lazily loads Mermaid in the browser and renders one diagram. It redraws when the site switches between light and dark mode.
  - `mermaid-options.ts` holds the shared layout settings and brand colors, so every diagram looks consistent. The component adds the theme name and security level on top.
- **`index.md`**: The home page, which uses the `home` layout.
- **`operate/`**: The largest area, and mostly runbook-style content. Its pages are tagged by type (task, concept or reference). The list shown covers:
  - Deployment: first deploy (staging, proxy and storage, monitoring, after launch), deploy and rollback, `ways-to-deploy/` (container PaaS, Docker server), hosting and deployment hardening.
  - Backups and recovery: backups, restoring, restore drills, the backup server, restic, rclone, Garage and the MongoDB database tools.
  - Observability: OpenTelemetry, Prometheus, Loki, Tempo, Grafana, Gatus, health checks, frontend observability and an observability reference.
  - Other operations: configuration, key rotation, locked-out accounts, a dependency drill and two-client stacks.
- **`build/`**: Build-oriented concept pages, for example `docker-and-podman.md`.
- About 41 more pages are not listed individually in the evidence.

## How it connects

The dependency graph links `docs/` to the repository root, `docs/modules/`, `docs/understand/`, `scripts/` and `src/infrastructure/`. The evidence only shows file names and page types, not the specific links, so the exact relationships are not confirmed.

- `docs/modules/` and `docs/understand/` appear to be sibling documentation sections that this site configuration serves.
- The operations pages (deploy, backups, observability) probably describe `scripts/` and `src/infrastructure/`. Check the pages themselves to confirm.
- The repository root is presumably where the docs build is run from.

## Where to start

- `docs/.vitepress/config.mts`: It defines the nav and sidebars, which give the best map of the whole site.
- `docs/operate/start.md`: The entry concept page for the operations section.

## Connected modules
```mermaid
flowchart LR
    m_docs["docs/"]
    m_docs_modules["docs/modules/<br/>65 files"]
    m_docs_understand["docs/understand/<br/>88 files"]
    m_scripts["scripts/<br/>129 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_docs --- m_docs_modules
    m_docs --- m_docs_understand
    m_docs --- m_scripts
    m_docs --- m_src_infrastructure
    style m_docs stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_docs_modules|docs/modules/]] · [[target-repo_docs_understand|docs/understand/]] · [[target-repo_scripts|scripts/]] · [[target-repo_src_infrastructure|src/infrastructure/]]

## Files
- `docs/.vitepress/config.mts` — This is the VitePress configuration for the "Boilerplate Node Backend" docs site, which documents the Express + MongoDB + Mongoose REST boilerplate. It sets the site metadata, a custom Mermaid rendering rule, Vite bundling tweaks, local search, the top nav, and the sidebars.
- `docs/.vitepress/theme/MermaidDiagram.vue` — A Vue single-file component that renders one Mermaid diagram on a VitePress docs site. It takes the diagram source as a prop, lazily loads Mermaid in the browser, draws the SVG into a `div.mermaid`, and redraws when the site switches between light and dark mode.
- `docs/.vitepress/theme/index.ts` — VitePress theme entry point. It extends the default VitePress theme, registers the `MermaidDiagram` component globally, and adds a click-to-zoom feature: clicking a rendered Mermaid diagram opens an enlarged copy in a full-screen overlay.
- `docs/.vitepress/theme/mermaid-options.ts` — Exports the shared Mermaid configuration used by every diagram on the documentation site. It centralizes layout settings and brand colors so all diagrams look consistent. `MermaidDiagram.vue` layers the theme name (light or dark) and the security level on top of these options.
- `docs/build/docker-and-podman.md` — type: concept
- `docs/index.md` — layout: home
- `docs/operate/backup-server.md` — type: task
- `docs/operate/backups-restore-drill.md` — type: task
- `docs/operate/backups-restoring.md` — type: task
- `docs/operate/backups.md` — type: task
- `docs/operate/configuration.md` — type: concept
- `docs/operate/dependency-drill.md` — type: task
- `docs/operate/deploy-and-rollback.md` — type: task
- `docs/operate/deployment-hardening.md` — type: reference
- `docs/operate/first-deploy-after-launch.md` — type: task
- `docs/operate/first-deploy-monitoring.md` — type: task
- `docs/operate/first-deploy-proxy-and-storage.md` — type: task
- `docs/operate/first-deploy-staging.md` — type: task
- `docs/operate/first-deploy.md` — type: task
- `docs/operate/frontend-observability.md` — type: concept
- `docs/operate/garage.md` — type: concept
- `docs/operate/gatus.md` — type: concept
- `docs/operate/grafana.md` — type: concept
- `docs/operate/health-checks.md` — type: concept
- `docs/operate/hosting.md` — type: reference
- `docs/operate/key-rotation.md` — type: task
- `docs/operate/locked-out-account.md` — type: task
- `docs/operate/loki.md` — type: concept
- `docs/operate/mongodb-database-tools.md` — type: concept
- `docs/operate/observability-reference.md` — type: reference
- `docs/operate/opentelemetry.md` — type: concept
- `docs/operate/prometheus.md` — type: concept
- `docs/operate/rclone.md` — type: concept
- `docs/operate/restic.md` — type: concept
- `docs/operate/start.md` — type: concept
- `docs/operate/tempo.md` — type: concept
- `docs/operate/two-client-stacks.md` — type: task
- `docs/operate/ways-to-deploy/container-paas.md` — type: concept
- `docs/operate/ways-to-deploy/docker-server.md` — type: concept
- `docs/operate/ways-to-deploy/index.md` — type: concept
- `docs/operate/ways-to-deploy/kubernetes.md` — type: concept
- `docs/operate/ways-to-deploy/managed-services.md` — type: concept
- `docs/operate/ways-to-deploy/shared-hosting.md` — type: concept
- `docs/operate/winston.md` — type: concept
- `docs/operate/zammad.md` — type: task
- `docs/reference/config.md` — type: reference
- `docs/reference/contracts.md` — type: reference
- `docs/reference/data.md` — type: reference
- `docs/reference/endpoints.md` — type: concept
- `docs/reference/errors.md` — type: reference
- `docs/reference/field-limits.md` — type: reference
- `docs/reference/glossary.md` — type: reference
- `docs/reference/observability.md` — type: reference
- `docs/reference/ops.md` — type: reference
- `docs/reference/package-dependencies.md` — type: reference
- `docs/reference/package-scripts.md` — type: reference
- `docs/reference/permission-vocabulary.md` — type: reference
- `docs/reference/responses.md` — type: reference
- `docs/reference/root.md` — type: reference
- `docs/reference/scripts.md` — type: reference
- `docs/reference/sorting.md` — type: reference
- `docs/reference/src-app.md` — type: reference
- `docs/reference/src-infrastructure.md` — type: reference
- `docs/reference/src-modules.md` — type: reference
- `docs/reference/start.md` — type: reference
- `docs/reference/tests.md` — type: reference
- `docs/use-the-shop/before-you-sell.md` — type: task
- `docs/use-the-shop/editor.md` — type: concept
- `docs/use-the-shop/manager.md` — type: concept
- `docs/use-the-shop/moderator.md` — type: concept
- `docs/use-the-shop/scope.md` — type: concept
- `docs/use-the-shop/shopper.md` — type: concept
- `docs/use-the-shop/start.md` — type: concept
- `docs/use-the-shop/support.md` — type: concept
- `docs/use-the-shop/test-me.md` — type: task
- `docs/use-the-shop/warehouse.md` — type: concept
- `docs/use-the-shop/when-something-goes-wrong-invoices-and-vat.md` — type: troubleshooting
- `docs/use-the-shop/when-something-goes-wrong-orders-and-delivery.md` — type: troubleshooting
- `docs/use-the-shop/when-something-goes-wrong-refunds.md` — type: troubleshooting
- `docs/use-the-shop/when-something-goes-wrong-returns.md` — type: troubleshooting
- `docs/use-the-shop/when-something-goes-wrong.md` — type: troubleshooting

---
[[target-repo_INDEX|← target-repo index]]
