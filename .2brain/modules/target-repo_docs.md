---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: docs/
files: 79
updated: 2026-12-14T16:54:31.488658+00:00
---

# docs/

## Purpose

`docs/` is the VitePress documentation site for the "Boilerplate Node Backend" (an Express + MongoDB + Mongoose REST boilerplate). It holds the Markdown content, organized into sections, along with the site configuration and theme customizations that build and render it, including Mermaid diagram support.

## Key parts

- **Site config: `docs/.vitepress/config.mts`**: sets site metadata, local search, the top nav and per-section sidebars. It also defines a custom Mermaid fence renderer and Vite settings that let Mermaid bundle under `docs:dev`.
- **Theme: `docs/.vitepress/theme/`**
  - `index.ts` extends the default VitePress theme, registers `MermaidDiagram` globally, and adds click-to-zoom, which opens an enlarged diagram in a full-screen overlay.
  - `MermaidDiagram.vue` lazily loads Mermaid in the browser, renders the diagram SVG, and redraws when the site switches between light and dark mode.
  - `mermaid-options.ts` holds the shared layout settings and brand colors so all diagrams look consistent. The component layers the theme name and security level on top.
- **Landing page: `docs/index.md`** uses the VitePress `home` layout.
- **Operations guides: `docs/operate/`** is the largest visible section. Its pages are tagged as `task`, `concept` or `reference`. They cover:
  - deployment and rollback, the first-deploy walkthrough (staging, proxy and storage, monitoring, post-launch), and hardening;
  - backups, restore drills and restoring;
  - key rotation and locked-out accounts;
  - configuration and health checks;
  - observability tooling (Prometheus, Grafana, Loki, Tempo, OpenTelemetry, Gatus);
  - storage and backup tooling (Garage, restic, rclone, MongoDB database tools);
  - `ways-to-deploy/`, which compares container PaaS, a Docker server, and Kubernetes.
- **Other sections:** about 39 further files are not listed individually. The connected `docs/modules/` and `docs/understand/` directories are probably the other major sections, but I haven't confirmed that.

## How it connects

- `docs/modules/` and `docs/understand/` are linked in the dependency graph. They are probably the sibling documentation sections that the site's nav and sidebars point to, though I haven't confirmed this.
- `scenarios/`, `scripts/`, `shared/` and `src/infrastructure/` are also linked. The pages in `docs/operate/` describe the operational side of the codebase, such as deployment, backups, and observability infrastructure. The evidence doesn't show whether these links are content references or build-time dependencies.

## Where to start

- `docs/.vitepress/config.mts`: the nav and sidebars show how the whole site is organized, and it also holds the Mermaid and Vite setup.
- `docs/operate/start.md`: the entry concept page for the operations section.

## Connected modules
```mermaid
flowchart LR
    m_docs["docs/"]
    m_docs_modules["docs/modules/<br/>64 files"]
    m_docs_understand["docs/understand/<br/>88 files"]
    m_scenarios["scenarios/<br/>57 files"]
    m_scripts["scripts/<br/>123 files"]
    m_shared["shared/<br/>52 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_docs --- m_docs_modules
    m_docs --- m_docs_understand
    m_docs --- m_scenarios
    m_docs --- m_scripts
    m_docs --- m_shared
    m_docs --- m_src_infrastructure
    style m_docs stroke-width:3px
```

[[target-repo_docs_modules|docs/modules/]] · [[target-repo_docs_understand|docs/understand/]] · [[target-repo_scenarios|scenarios/]] · [[target-repo_scripts|scripts/]] · [[target-repo_shared|shared/]] · [[target-repo_src_infrastructure|src/infrastructure/]]

## Files
- `docs/.vitepress/config.mts` — VitePress configuration for the "Boilerplate Node Backend" docs site (an Express + MongoDB + Mongoose REST boilerplate). It sets site metadata, a local search provider, the top nav, the per-section sidebars, a custom Mermaid fence renderer, and Vite settings that let Mermaid bundle under `docs:dev`.
- `docs/.vitepress/theme/MermaidDiagram.vue` — A Vue single-file component that renders one Mermaid diagram on a VitePress docs site. It takes the diagram source as a prop, lazily loads Mermaid in the browser, draws the SVG into a `div.mermaid`, and redraws when the site switches between light and dark mode.
- `docs/.vitepress/theme/index.ts` — VitePress theme entry point. It extends the default VitePress theme, registers the `MermaidDiagram` component globally, and adds a click-to-zoom feature: clicking a rendered Mermaid diagram opens an enlarged copy in a full-screen overlay.
- `docs/.vitepress/theme/mermaid-options.ts` — Exports the shared Mermaid configuration used by every diagram on the documentation site. It centralizes layout settings and brand colors so all diagrams look consistent. `MermaidDiagram.vue` layers the theme name (light or dark) and the security level on top of these options.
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
- `docs/use-the-shop/when-something-goes-wrong-orders-and-delivery.md` — type: troubleshooting
- `docs/use-the-shop/when-something-goes-wrong-refunds.md` — type: troubleshooting
- `docs/use-the-shop/when-something-goes-wrong-returns.md` — type: troubleshooting
- `docs/use-the-shop/when-something-goes-wrong.md` — type: troubleshooting

---
[[target-repo_INDEX|← target-repo index]]
