---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: docs/understand/
<<<<<<< HEAD
files: 88
updated: 2026-12-14T16:54:57.091981+00:00
=======
files: 65
updated: 2026-12-19T06:41:15.393871+00:00
>>>>>>> core
---

# docs/understand/

## Purpose

<<<<<<< HEAD
`docs/understand/` holds the explanatory, concept-level documentation for the codebase. It covers architecture, authorization, data protection and retention, API standards, analytics, i18n, email and rendering, events and logging, external services, and extension points. Its pages are mostly typed `concept`, with a few `reference` pages. It also contains a `defences/` subsection on security defences. It explains why and how the system is designed, as opposed to task-oriented how-to guides.

## Key parts

- **Architecture and layering**: `architecture.md`, `domain-layer.md`, `domain-layer-folder.md`, `branches-and-forks.md`. These describe the overall structure and how the domain layer is organised.
- **Authorization**: `authorization.md`, `authorization-model.md`, `authorization-people.md`. These split the access-control story into the overview, the model, and the people side.
- **Data protection and retention**: `data-protection.md` and the `data-retention*.md` family (`-accounts`, `-holds`, `-orders`). The overview page is split into per-topic pages for accounts, holds and orders.
- **Cross-cutting concerns**: `api-standards.md`, `analytics.md`, `email-and-rendering.md`, `events-and-logging.md`, `i18n.md`, `external-services.md`.
- **Reference**: `extension-points.md`, a `reference` page on where the system can be extended.
- **`defences/`**: a security-defences section with its own `index.md`. It has one concept page per threat area:
  - authentication, authorization, injection, SSRF, denial-of-service, supply-chain
  - files and uploads, HTTP and caches, API surface, client-side, real-time
  - email, data layer, infrastructure, runtime, business logic
  - automation and abuse, disclosure, human and social
  
  `a-to-z.md` is a `reference` page.
- About 48 further pages are not itemised here.

## How it connects

The module is documentation, and the dependency graph links it to the code areas it describes: `src/`, `src/infrastructure/`, `shared/`, and the feature modules `src/modules/account/`, `src/modules/notes/` and `src/modules/payments/`. The retention pages for accounts, holds and orders presumably relate to the account and payments modules, but the evidence does not confirm this. It also sits under the wider `docs/` tree and the repository root. I can't confirm the exact links between individual pages and code from the information available.

## Where to start

- `architecture.md`: the overall structure, which gives context for the other pages.
- `defences/index.md`: the entry point to the security section, if you are interested in defences. Otherwise, go to `authorization.md` for the access-control overview.
=======
`docs/understand/` is the conceptual layer of the documentation. Its pages explain how the system is built and why: architecture, layering, request handling, data stores, messaging, security, and cross-cutting concerns. It is explanatory material to read, not a how-to or operations runbook. Pages are mostly typed `concept`, plus a few `reference` pages.

## Key parts

- **Architecture and layering**: `architecture.md`, `layers.md`, `layers-quick-map.md`, `domain-layer.md`, `domain-layer-folder.md`, `observability-layer.md`.
- **Modules**: `modules.md`, `modules-graph.md`, `modules-tiers.md`, `modules-template.md`. These cover how the code is split into modules, how they depend on each other, how they are tiered, and the template for a new one.
- **Request handling**: `request-flow.md`, `request-flow-strategies.md`, `request-flow-errors.md`, `request-input.md`, `api-standards.md`, `idempotency.md`.
- **Authorization**: `authorization.md`, `authorization-model.md`, `authorization-people.md`.
- **Data and persistence**: `mongodb-mongoose.md`, `data-protection.md`, `data-retention.md`, `data-retention-accounts.md`, `branches-and-forks.md`.
- **Redis cache**: `redis-cache.md`, `redis-cache-keys.md`, `redis-cache-refresh.md`, `redis-cache-workers.md`.
- **Messaging and async work**: `rabbitmq.md`, `rabbitmq-usage.md`, `outbox.md`.
- **Cross-cutting concerns**: `events-and-logging.md`, `analytics.md`, `i18n.md`, `email-and-rendering.md`, `image-processing.md`, `external-services.md`.
- **Reference pages**: `extension-points.md` and `mechanisms.md`.
- **Navigation**: `reading-path.md` suggests an order in which to read the pages.
- **Subfolder**: `defences/` is a separate documentation module. The page list above was truncated (25 more files not shown).

## How it connects

- **`docs/understand/defences/`**: a subfolder of this module that the dependency graph treats as its own module. This module is linked to it.
- **`docs/modules/`**: the module-oriented pages here (`modules.md`, `modules-graph.md`, `modules-tiers.md`, `modules-template.md`) are linked to this directory.
- **`docs/operate/` and `docs/reference/`**: sibling documentation areas that link to and from these concept pages. The graph shows the relationship but not its details.
- **`scripts/audit/`**: connected in the dependency graph. Nothing I could see says how, and I could not read the files.
- **Repository root (`/`)**: also connected in the dependency graph.

## Where to start

- `reading-path.md`: the guided order for the rest of the pages.
- `architecture.md`: the overall picture. Follow it with `layers-quick-map.md` for a fast map of the layers.
>>>>>>> core

## Connected modules
```mermaid
flowchart LR
    m_docs_understand["docs/understand/"]
    m_docs["docs/<br/>79 files"]
    m_shared["shared/<br/>52 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_src_modules_account["src/modules/account/<br/>221 files"]
    m_src_modules_notes["src/modules/notes/<br/>54 files"]
    m_src_modules_payments["src/modules/payments/<br/>125 files"]
    m_docs_understand --- m_docs
    m_docs_understand --- m_shared
    m_docs_understand --- m_src
    m_docs_understand --- m_src_infrastructure
    m_docs_understand --- m_src_modules_account
    m_docs_understand --- m_src_modules_notes
    m_docs_understand --- m_src_modules_payments
    style m_docs_understand stroke-width:3px
```

<<<<<<< HEAD
[[target-repo_ROOT|/ (repository root)]] · [[target-repo_docs|docs/]] · [[target-repo_shared|shared/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_notes|src/modules/notes/]] · [[target-repo_src_modules_payments|src/modules/payments/]]
=======
[[target-repo_ROOT|/ (repository root)]] · [[target-repo_docs_modules|docs/modules/]] · [[target-repo_docs_operate|docs/operate/]] · [[target-repo_docs_reference|docs/reference/]] · [[target-repo_docs_understand_defences|docs/understand/defences/]] · [[target-repo_scripts_audit|scripts/audit/]]
>>>>>>> core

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
