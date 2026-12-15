---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: docs/modules/
files: 64
updated: 2026-12-14T16:54:49.022651+00:00
---

# docs/modules/

## Purpose

This directory is the "vertical" cut of the codebase's documentation: one page per domain module, with a few domains split into sub-pages. `start.md` is the index. The directory follows one rule: a module page owns a *decision*, and a horizontal page elsewhere in the docs owns a *mechanism*. Each page documents a module under `src/modules/`. It states what the module owns, what it depends on, and what breaks if you change it.

## Key parts

- **Index and map**: `start.md` explains which docs section answers which question. It also holds a generated module dependency diagram and table. `npm run regenerate` rebuilds that diagram from the `dependency-cruiser` graph, and `npm run check` fails if it has drifted.
- **Identity and access**: `account*.md` covers signup, login, sessions (cookie, JWT, step-up), two-factor, OAuth, and proof and export. `access.md` covers the tenant and membership model behind role checks. `users.md`, `api-keys.md`, `addresses.md`, `antibot.md` and `audit-logs.md` sit alongside them.
- **Commerce flow**: `products*.md`, `cart*.md`, `inventory*.md` (reservations, preorders and backorders, orphaned holds), `orders*.md` (creation and exports, status and timeline, withdrawal and hold), `invoicing.md`, `delivery*.md` and `returns*.md`.
- **Payments**: `payments.md` plus sub-pages for the provider port, offline payments, refunds, settlement, disputes and adapters, and staff and retention.
- **Shop and operator**: `shop.md` covers time zone, currency, shipping countries and return destinations. `site.md` covers the operator identity published on `GET /config`. `locales.md`, `stats.md` (read on demand, nothing stored) and `sitemap.md` are also here.
- **Tasks, messaging and integrations**: `tasks*.md`, `shop-tasks*.md`, `notifications.md`, `notes.md`, `webhooks*.md`, `stock-alerts.md`, `wishlist.md`, `zammad.md`, `browser.md` and `observability.md`.

Each page follows the same shape. It has an "At a glance" box (**Owns**, **Depends on**, **Breaks if you change**) and a generated "neighbourhood" graph. Longer topics are split into `<module>-<topic>.md` sub-pages.

## How it connects

The modules directory sits inside the wider `docs/` site. `start.md` links out to the sibling sections: Demo Shop (`use-the-shop`), Theory (`understand`), Tools, the API contracts page in `build`, and the Files reference in `reference`. Module pages link back to `understand` for general mechanisms. For example, `account.md` links to the data-retention page for the erasure ledger, and `start.md` links to `audit-logs.md#audit-events` for audit actions. The module pages also link to each other. Those links follow the real cross-module imports. For example, `orders.md` names `access`, `inventory`, `products`, `shop` and `users` as dependencies.

## Where to start

Read `start.md` first. It gives the reading rule for the whole docs site and the generated dependency map, which shows which modules are leaves and which sit on top. Then read one representative page, such as `orders.md` or `account.md`, to see the "At a glance" format that every module page follows.

## Connected modules
```mermaid
flowchart LR
    m_docs_modules["docs/modules/"]
    m_docs["docs/<br/>79 files"]
    m_docs_modules --- m_docs
    style m_docs_modules stroke-width:3px
```

[[target-repo_docs|docs/]]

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
