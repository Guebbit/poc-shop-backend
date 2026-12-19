---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: docs/modules/
<<<<<<< HEAD
files: 64
updated: 2026-12-15T06:48:51.445755+00:00
=======
files: 22
updated: 2026-12-19T06:40:50.022122+00:00
>>>>>>> core
---

# docs/modules/

## Purpose

<<<<<<< HEAD
This directory is the "Modules" section of the docs site: one page per domain module in the codebase (`src/modules/<name>/`). It is the vertical cut through the code. Each page says what a module owns, what it depends on and what breaks if you change it. The rule is that a horizontal page owns a mechanism and a module page owns a decision. Deleting a module should remove exactly one page from the site. Every page is `type: concept` and written for developers.

## Key parts

- **`start.md`** is the section index. It has a table of which docs section answers which question, plus a generated dependency map. `npm run regenerate` produces the map from the `dependency-cruiser` graph. `npm run check` fails if the map has drifted from the imports.
- **Identity and access:**
  - `access` holds the tenant and membership model that role checks read.
  - `account` covers signup, login, sessions, two-factor, OAuth, export and deletion. Its sub-pages are `account-oauth*`, `account-sessions*`, `account-two-factor` and `account-proof-and-export`.
  - `users` is admin-side user management, and `addresses` is the address book.
  - `api-keys` holds long-lived credentials, and `antibot` holds the human-challenge endpoints.
- **Catalogue and shop setup:** `products` (with `products-states`), `shop`, `site`, `locales`, `sitemap`, `wishlist`, `stock-alerts` and `notes`.
- **Order flow:**
  - `cart` and `cart-checkout` cover the cart and the checkout transaction.
  - `orders` has sub-pages for creation and exports, status and timeline, and withdrawal and hold.
  - `payments` has sub-pages for the provider port, refunds, settlement, offline payments, disputes and adapters, and staff and retention.
  - `inventory` has sub-pages for reservations, orphaned holds, and preorders and backorders.
  - `delivery` has sub-pages for records, acts, and lost and replaced shipments.
  - `invoicing` issues invoices and credit notes, and `returns` has sub-pages for remedies, statuses and cancellation, and withdrawal.
- **Operations and support:**
  - `tasks` and `shop-tasks` have sub-pages for lifecycle, notices and to-dos.
  - `notifications` is the per-user inbox, and `webhooks` (with `webhooks-delivery`) sends outbound events.
  - `zammad` is an optional help-desk integration, and `stats` covers sales numbers.
  - `audit-logs` and `observability` cover the audit trail and the operator-facing health, metrics and SSE surface.
  - `browser` is the headless Chromium used for PDF rendering.

## How it connects

The only dependency in the graph is the parent `docs/` tree. The pages link out to other docs sections, such as `../understand/data-retention.md` and the "Demo Shop", "Theory", "Tools", "API" and "Files" sections named in `start.md`. Within this directory the pages link to each other, and each page's "Depends on" line mirrors the real cross-module imports in the code, which go through each module's `index.ts`. For example:

- `access` and `antibot` depend on nothing.
- `account` depends on `users`.
- `orders` depends on `access`, `inventory`, `products`, `shop` and `users`.
- `payments` depends on `orders` and `shop`.
- `cart` depends on more modules than any other.

## Where to start

- **`start.md`:** read it first for the section's conventions and the dependency map.
- **`cart.md`, then `orders.md`:** these follow the main shop flow, and the "At a glance" boxes on `cart.md` and `orders.md` show how every page is laid out.
=======
This directory holds the per-domain pages of the wiki. Each page covers one backend module end to end: what it owns, what it depends on, and the decisions behind it. It is the vertical cut through the codebase. The rest of the site is the horizontal cut, where a horizontal page owns a mechanism and a module page owns a decision. Deleting a module folder under `src/modules/` should remove exactly one page here.

## Key parts

- **`start.md`** is the index. It has a generated dependency diagram and table, and a generated list of every module grouped by tier. `npm run regenerate` rebuilds both from the import graph and each module's `module.yaml`. It also holds hand-written notes on couplings the import graph can't see, on how backend modules map to frontend ones, and on what a module may mount.
- **Identity and access.**
  - `access.md` covers the headless tenant and membership model that role checks read.
  - `account.md` covers signup, login, sessions, two-factor, OAuth and the account lifecycle.
  - `users.md` covers admin-side user management and the user record.
  - `api-keys.md` covers long-lived programmatic credentials that use the same permission model as sessions.
- **Deeper pages for `account`.**
  - OAuth: `account-oauth.md` and `account-oauth-flow.md`.
  - Sessions: `account-sessions.md`, `account-sessions-cookie.md`, `account-sessions-jwt.md` and `account-sessions-step-up.md`.
  - `account-two-factor.md`.
  - `account-proof-and-export.md`, which covers proving an email address, scheduled deletion and data export.
- **`users-siblings-and-erasure.md`** covers what other modules may call on `users`, and the difference between a soft delete and an erasure.
- **Platform and edge modules.**
  - `antibot.md` covers the human-challenge port.
  - `locales.md` covers language discovery and the message dictionary.
  - `site.md` covers the operator identity that `GET /config` publishes.
- **Audit and monitoring.**
  - `audit-logs.md` covers the audit trail and its read endpoint.
  - `observability.md` covers health, metrics, the platform operator's audit read and the SSE stream.
- **Delivery and template.**
  - `webhooks.md` and `webhooks-delivery.md` cover outbound event delivery, with delivery, retries and switches on the second page.
  - `notes.md` covers the module to copy when starting a new domain.

## How it connects

- **`docs/understand/`**: Pages link here for general mechanisms and rules. Examples are the module rules, Strategic DDD, data retention, and events and logging. Module pages keep only the module's own decisions and link back for the general explanation.
- **`docs/understand/defences/`**: Security-facing pages link here. These are mostly `account` and its sub-pages, `users`, `api-keys`, `antibot`, `webhooks` and `observability`. They cite defence pages such as authentication, SSRF, crypto and secrets, and automation and abuse.
- **`docs/operate/`**: Operational pages link here from `account`, `observability`, `users` and the other modules that have runbooks. Examples are the locked-out account page, the backup and restore page, key rotation, Prometheus, Loki and Winston.
- **`docs/reference/`**: Pages link here for lookups. `start.md` points to the Endpoints and Modules (files) tables, and other module pages link to the package dependencies, responses, ops and observability references.
- **Repository root**: `start.md` refers to code and tooling at the root. These include `src/modules/<name>/`, each module's `module.yaml` and `module.ts`, `app/routes.ts`, and the `npm run regenerate` and `check:contracts` scripts. Those scripts keep the generated parts of `start.md` in sync.

## Where to start

- **`start.md`**: Read it first for the module map, the tier list, and the warning about couplings that don't show up as imports.
- **`account.md`**: Read it next as the largest module page. It shows the page format (an "At a glance" box with Owns and Depends on) and links out to the deeper session, OAuth and two-factor pages.
>>>>>>> core

## Connected modules
```mermaid
flowchart LR
    m_docs_modules["docs/modules/"]
<<<<<<< HEAD
    m_docs["docs/<br/>79 files"]
    m_docs_modules --- m_docs
    style m_docs_modules stroke-width:3px
```

[[target-repo_docs|docs/]]
=======
    m_docs_operate["docs/operate/<br/>38 files"]
    m_docs_reference["docs/reference/<br/>21 files"]
    m_docs_understand["docs/understand/<br/>65 files"]
    m_docs_understand_defences["docs/understand/defences/<br/>21 files"]
    m_docs_modules --- m_docs_operate
    m_docs_modules --- m_docs_reference
    m_docs_modules --- m_docs_understand
    m_docs_modules --- m_docs_understand_defences
    style m_docs_modules stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_docs_operate|docs/operate/]] · [[target-repo_docs_reference|docs/reference/]] · [[target-repo_docs_understand|docs/understand/]] · [[target-repo_docs_understand_defences|docs/understand/defences/]]
>>>>>>> core

## Files
- `docs/modules/access.md` — type: concept
- `docs/modules/account-oauth-flow.md` — type: concept
- `docs/modules/account-oauth.md` — type: concept
- `docs/modules/account-proof-and-export.md` — type: concept
- `docs/modules/account-sessions-cookie.md` — type: concept
- `docs/modules/account-sessions-jwt.md` — type: concept
- `docs/modules/account-sessions-step-up.md` — type: concept
- `docs/modules/account-sessions.md` — type: concept
- `docs/modules/account-two-factor.md` — type: concept
- `docs/modules/account.md` — type: concept
- `docs/modules/addresses.md` — type: concept
- `docs/modules/antibot.md` — type: concept
- `docs/modules/api-keys.md` — type: concept
- `docs/modules/audit-logs.md` — type: concept
- `docs/modules/browser.md` — type: concept
- `docs/modules/cart-checkout.md` — type: concept
- `docs/modules/cart.md` — type: concept
- `docs/modules/delivery-acts.md` — type: concept
- `docs/modules/delivery-lost-and-replaced.md` — type: concept
- `docs/modules/delivery-records.md` — type: concept
- `docs/modules/delivery.md` — type: concept
- `docs/modules/inventory-reservations-orphaned-holds.md` — type: concept
- `docs/modules/inventory-reservations-preorders-and-backorders.md` — type: concept
- `docs/modules/inventory-reservations.md` — type: concept
- `docs/modules/inventory.md` — type: concept
- `docs/modules/invoicing.md` — type: concept
- `docs/modules/locales.md` — type: concept
- `docs/modules/notes.md` — type: concept
- `docs/modules/notifications.md` — type: concept
- `docs/modules/observability.md` — type: concept
- `docs/modules/orders-creation-and-exports.md` — type: concept
- `docs/modules/orders-status-and-timeline.md` — type: concept
- `docs/modules/orders-withdrawal-and-hold.md` — type: concept
- `docs/modules/orders.md` — type: concept
- `docs/modules/payments-disputes-and-adapters.md` — type: concept
- `docs/modules/payments-offline.md` — type: concept
- `docs/modules/payments-provider-port.md` — type: concept
- `docs/modules/payments-refunds.md` — type: concept
- `docs/modules/payments-settlement.md` — type: concept
- `docs/modules/payments-staff-and-retention.md` — type: concept
- `docs/modules/payments.md` — type: concept
- `docs/modules/products-states.md` — type: concept
- `docs/modules/products.md` — type: concept
- `docs/modules/returns-remedies.md` — type: concept
- `docs/modules/returns-statuses-and-cancellation.md` — type: concept
- `docs/modules/returns-withdrawal.md` — type: concept
- `docs/modules/returns.md` — type: concept
- `docs/modules/shop-tasks-notices.md` — type: concept
- `docs/modules/shop-tasks-todos.md` — type: concept
- `docs/modules/shop.md` — type: concept
- `docs/modules/site.md` — type: concept
- `docs/modules/sitemap.md` — type: concept
- `docs/modules/start.md` — type: concept
- `docs/modules/stats.md` — type: concept
- `docs/modules/stock-alerts.md` — type: concept
- `docs/modules/tasks-lifecycle.md` — type: concept
- `docs/modules/tasks-notices.md` — type: concept
- `docs/modules/tasks.md` — type: concept
- `docs/modules/users-siblings-and-erasure.md` — type: concept
- `docs/modules/users.md` — type: concept
- `docs/modules/webhooks-delivery.md` — type: concept
- `docs/modules/webhooks.md` — type: concept
- `docs/modules/wishlist.md` — type: concept
- `docs/modules/zammad.md` — type: concept

---
[[target-repo_INDEX|← target-repo index]]
