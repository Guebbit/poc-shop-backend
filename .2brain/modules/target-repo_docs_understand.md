---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: docs/understand/
files: 88
updated: 2026-12-19T08:57:10.176143+00:00
---

# docs/understand/

## Purpose

`docs/understand/` holds the conceptual documentation for the project. Its pages explain how the system is designed and why. They cover the architecture, the domain layer, authorization, data protection and retention, security defences, and cross-cutting concerns such as analytics, events and logging, i18n, and email. Most pages are typed `concept`. A few are `reference` pages, such as the extension points and the defences A-to-Z. The listing shows 40 of the module's 88 files, so some topics here are not covered below.

## Key parts

- **Architecture and structure**
  - `architecture.md`
  - `domain-layer.md`
  - `domain-layer-folder.md`
  - `branches-and-forks.md`
  - `extension-points.md` (reference)
  - `external-services.md`
  - `api-standards.md`
- **Authorization**
  - `authorization.md`
  - `authorization-model.md`
  - `authorization-people.md`
- **Data protection and retention**
  - `data-protection.md`
  - `data-retention.md`
  - `data-retention-accounts.md`
  - `data-retention-holds.md`
  - `data-retention-orders.md`
- **Cross-cutting concerns**
  - `analytics.md`
  - `events-and-logging.md`
  - `email-and-rendering.md`
  - `i18n.md`
- **`defences/`**: a security sub-collection with `index.md` as its entry point.
  - It has one page per threat area: authentication, authorization, injection, SSRF, denial of service, API surface, client-side, data layer, files and uploads, HTTP and caches, real-time, runtime, infrastructure, supply chain, email, automation and abuse, business logic, disclosure, and human and social.
  - `a-to-z.md` is a reference page.

## How it connects

The dependency graph links this module to the repository root, `docs/`, `docs/modules/`, and `docs/operate/`. `docs/understand/` is one section of the wider `docs/` tree. Its conceptual pages sit alongside the per-module documentation in `docs/modules/` and the operational documentation in `docs/operate/`. The file list doesn't show the individual links between these sections, so check the pages themselves for the specifics.

## Where to start

- `architecture.md`: the overall picture of the system. Read it first.
- `defences/index.md`: the entry point to the security material, if your work touches security.

## Connected modules
```mermaid
flowchart LR
    m_docs_understand["docs/understand/"]
    m_docs["docs/<br/>81 files"]
    m_docs_modules["docs/modules/<br/>65 files"]
    m_scenarios["scenarios/<br/>58 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_src_modules_notes["src/modules/notes/<br/>54 files"]
    m_docs_understand --- m_docs
    m_docs_understand --- m_docs_modules
    m_docs_understand --- m_scenarios
    m_docs_understand --- m_src
    m_docs_understand --- m_src_infrastructure
    m_docs_understand --- m_src_modules_notes
    style m_docs_understand stroke-width:3px
```

[[target-repo_docs|docs/]] · [[target-repo_docs_modules|docs/modules/]] · [[target-repo_scenarios|scenarios/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules_notes|src/modules/notes/]]

## Files
- `docs/understand/analytics.md` — type: concept
- `docs/understand/api-standards.md` — type: concept
- `docs/understand/architecture.md` — type: concept
- `docs/understand/authorization-model.md` — type: concept
- `docs/understand/authorization-people.md` — type: concept
- `docs/understand/authorization.md` — type: concept
- `docs/understand/branches-and-forks.md` — type: concept
- `docs/understand/data-protection.md` — type: concept
- `docs/understand/data-retention-accounts.md` — type: concept
- `docs/understand/data-retention-holds.md` — type: concept
- `docs/understand/data-retention-orders.md` — type: concept
- `docs/understand/data-retention.md` — type: concept
- `docs/understand/defences/a-to-z.md` — type: reference
- `docs/understand/defences/api-surface.md` — type: concept
- `docs/understand/defences/authentication.md` — type: concept
- `docs/understand/defences/authorization.md` — type: concept
- `docs/understand/defences/automation-and-abuse.md` — type: concept
- `docs/understand/defences/business-logic.md` — type: concept
- `docs/understand/defences/client-side.md` — type: concept
- `docs/understand/defences/data-layer.md` — type: concept
- `docs/understand/defences/denial-of-service.md` — type: concept
- `docs/understand/defences/disclosure.md` — type: concept
- `docs/understand/defences/email.md` — type: concept
- `docs/understand/defences/files-and-uploads.md` — type: concept
- `docs/understand/defences/http-and-caches.md` — type: concept
- `docs/understand/defences/human-and-social.md` — type: concept
- `docs/understand/defences/index.md` — type: concept
- `docs/understand/defences/infrastructure.md` — type: concept
- `docs/understand/defences/injection.md` — type: concept
- `docs/understand/defences/real-time.md` — type: concept
- `docs/understand/defences/runtime.md` — type: concept
- `docs/understand/defences/ssrf.md` — type: concept
- `docs/understand/defences/supply-chain.md` — type: concept
- `docs/understand/domain-layer-folder.md` — type: concept
- `docs/understand/domain-layer.md` — type: concept
- `docs/understand/email-and-rendering.md` — type: concept
- `docs/understand/events-and-logging.md` — type: concept
- `docs/understand/extension-points.md` — type: reference
- `docs/understand/external-services.md` — type: concept
- `docs/understand/i18n.md` — type: concept
- `docs/understand/idempotency.md` — type: concept
- `docs/understand/image-processing.md` — type: concept
- `docs/understand/layers-quick-map.md` — type: concept
- `docs/understand/layers.md` — type: concept
- `docs/understand/mechanisms.md` — type: reference
- `docs/understand/modules-graph.md` — type: concept
- `docs/understand/modules-template.md` — type: concept
- `docs/understand/modules-tiers.md` — type: concept
- `docs/understand/modules.md` — type: concept
- `docs/understand/mongodb-mongoose.md` — type: concept
- `docs/understand/observability-layer.md` — type: concept
- `docs/understand/outbox.md` — type: concept
- `docs/understand/rabbitmq-usage.md` — type: concept
- `docs/understand/rabbitmq.md` — type: concept
- `docs/understand/reading-path.md` — type: concept
- `docs/understand/redis-cache-keys.md` — type: concept
- `docs/understand/redis-cache-refresh.md` — type: concept
- `docs/understand/redis-cache-workers.md` — type: concept
- `docs/understand/redis-cache.md` — type: concept
- `docs/understand/request-flow-errors.md` — type: concept
- `docs/understand/request-flow-strategies.md` — type: concept
- `docs/understand/request-flow.md` — type: concept
- `docs/understand/request-input.md` — type: concept
- `docs/understand/runtime.md` — type: concept
- `docs/understand/scaling.md` — type: concept
- `docs/understand/security-auth.md` — type: concept
- `docs/understand/security-decisions.md` — type: concept
- `docs/understand/security-m2m.md` — type: concept
- `docs/understand/security-rotation.md` — type: concept
- `docs/understand/security-two-factor.md` — type: concept
- `docs/understand/security.md` — type: concept
- `docs/understand/sessions.md` — type: concept
- `docs/understand/shared-rules.md` — type: concept
- `docs/understand/start.md` — type: concept
- `docs/understand/strategic-ddd-barrel.md` — type: concept
- `docs/understand/strategic-ddd-subdomains.md` — type: concept
- `docs/understand/strategic-ddd.md` — type: concept
- `docs/understand/tactical-ddd-money.md` — type: concept
- `docs/understand/tactical-ddd.md` — type: concept
- `docs/understand/tenancy.md` — type: concept
- `docs/understand/tool-map.md` — type: concept
- `docs/understand/tools-explained-core.md` — type: concept
- `docs/understand/tools-explained-observability.md` — type: concept
- `docs/understand/tools-explained.md` — type: concept
- `docs/understand/write-methods-conditional.md` — type: concept
- `docs/understand/write-methods-errors.md` — type: concept
- `docs/understand/write-methods-post.md` — type: concept
- `docs/understand/write-methods.md` — type: concept

---
[[target-repo_INDEX|← target-repo index]]
