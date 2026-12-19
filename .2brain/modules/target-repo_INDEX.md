---
tags:
  - 2brain
  - 2brain/index
  - project/target-repo
type: index
modules: 30
updated: 2026-12-19T12:57:54.137906+00:00
---

# target-repo

`target-repo` appears to be a modular back-end for an e-commerce or order-management platform. Most of its code sits in `src/`, where `src/modules/` holds domain modules such as `account`, `cart`, `orders`, `payments`, `products`, `inventory`, `delivery`, `invoicing`, `returns`, `users`, `webhooks`, `notifications` and `zammad`. Shared plumbing lives in `src/infrastructure/` and `shared/`. Around the code are `docs/` (with `modules/` and `understand/` sections), `scenarios/`, `scripts/` (including `scripts/contracts/`), `docker/`, and a large set of files at the repository root.

## Module map
```mermaid
flowchart LR
    m_docker["docker/<br/>46 files"]
    m_docs["docs/<br/>81 files"]
    m_docs_modules["docs/modules/<br/>65 files"]
    m_docs_understand["docs/understand/<br/>88 files"]
    m_scenarios["scenarios/<br/>58 files"]
    m_scripts["scripts/<br/>129 files"]
    m_scripts_contracts["scripts/contracts/<br/>47 files"]
    m_shared["shared/<br/>55 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_src_modules["src/modules/<br/>301 files"]
    m_src_modules_account["src/modules/account/<br/>220 files"]
    m_src_modules_account_controllers["src/modules/account/controllers/<br/>44 files"]
    m_src_modules_cart["src/modules/cart/<br/>83 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_src_modules_inventory["src/modules/inventory/<br/>71 files"]
    m_src_modules_invoicing["src/modules/invoicing/<br/>60 files"]
    m_src_modules_locales["src/modules/locales/<br/>57 files"]
    m_src_modules_notes["src/modules/notes/<br/>54 files"]
    m_src_modules_notifications["src/modules/notifications/<br/>41 files"]
    m_src_modules_observability["src/modules/observability/<br/>44 files"]
    m_src_modules_orders["src/modules/orders/<br/>160 files"]
    m_src_modules_payments["src/modules/payments/<br/>129 files"]
    m_src_modules_products["src/modules/products/<br/>79 files"]
    m_src_modules_returns["src/modules/returns/<br/>94 files"]
    m_src_modules_tasks["src/modules/tasks/<br/>69 files"]
    m_src_modules_users["src/modules/users/<br/>97 files"]
    m_src_modules_webhooks["src/modules/webhooks/<br/>72 files"]
    m_src_modules_zammad["src/modules/zammad/<br/>40 files"]
    m_root["/ (repository root)<br/>637 files"]
    m_scenarios --- m_scripts
    m_scenarios --- m_src
    m_scenarios --- m_src_infrastructure
    m_scenarios --- m_src_modules
    m_scenarios --- m_src_modules_account
    m_scenarios --- m_src_modules_delivery
    m_scenarios --- m_src_modules_invoicing
    m_scenarios --- m_src_modules_orders
    m_scenarios --- m_src_modules_payments
    m_scenarios --- m_src_modules_products
    m_scenarios --- m_src_modules_users
    m_scripts --- m_src
    m_scripts --- m_src_infrastructure
    m_scripts --- m_src_modules
    m_scripts --- m_src_modules_account
    m_scripts --- m_src_modules_users
    m_scripts_contracts --- m_src_infrastructure
    m_shared --- m_src_infrastructure
    m_src --- m_src_infrastructure
    m_src --- m_src_modules
    m_src --- m_src_modules_account
    m_src --- m_src_modules_cart
    m_src --- m_src_modules_delivery
    m_src --- m_src_modules_inventory
    m_src --- m_src_modules_invoicing
    m_src --- m_src_modules_notifications
    m_src --- m_src_modules_orders
    m_src --- m_src_modules_payments
    m_src --- m_src_modules_products
    m_src --- m_src_modules_returns
    m_src --- m_src_modules_tasks
    m_src --- m_src_modules_users
    m_src --- m_src_modules_webhooks
    m_src_infrastructure --- m_src_modules
    m_src_infrastructure --- m_src_modules_account
    m_src_infrastructure --- m_src_modules_cart
    m_src_infrastructure --- m_src_modules_delivery
    m_src_infrastructure --- m_src_modules_inventory
    m_src_infrastructure --- m_src_modules_invoicing
    m_src_infrastructure --- m_src_modules_notes
    m_src_infrastructure --- m_src_modules_notifications
    m_src_infrastructure --- m_src_modules_observability
    m_src_infrastructure --- m_src_modules_orders
    m_src_infrastructure --- m_src_modules_payments
    m_src_infrastructure --- m_src_modules_products
    m_src_infrastructure --- m_src_modules_returns
    m_src_infrastructure --- m_src_modules_tasks
    m_src_infrastructure --- m_src_modules_users
    m_src_infrastructure --- m_src_modules_webhooks
    m_src_infrastructure --- m_src_modules_zammad
    m_src_modules --- m_src_modules_account
    m_src_modules --- m_src_modules_cart
    m_src_modules --- m_src_modules_delivery
    m_src_modules --- m_src_modules_invoicing
    m_src_modules --- m_src_modules_orders
    m_src_modules --- m_src_modules_payments
    m_src_modules --- m_src_modules_products
    m_src_modules --- m_src_modules_tasks
    m_src_modules --- m_src_modules_users
    m_src_modules_account --- m_src_modules_delivery
    m_src_modules_account --- m_src_modules_invoicing
    m_src_modules_account --- m_src_modules_orders
    m_src_modules_account --- m_src_modules_payments
    m_src_modules_account --- m_src_modules_products
    m_src_modules_account --- m_src_modules_users
    m_src_modules_delivery --- m_src_modules_users
    m_src_modules_invoicing --- m_src_modules_users
    m_src_modules_orders --- m_src_modules_users
    m_src_modules_payments --- m_src_modules_users
    m_src_modules_products --- m_src_modules_users
```

_105 lower-traffic connection(s) hidden to keep the diagram readable._

## Modules
- [[target-repo_docker|docker/]] — 46 files, 2 connected modules
- [[target-repo_docs|docs/]] — 81 files, 5 connected modules
- [[target-repo_docs_modules|docs/modules/]] — 65 files, 3 connected modules
- [[target-repo_docs_understand|docs/understand/]] — 88 files, 6 connected modules
- [[target-repo_scenarios|scenarios/]] — 58 files, 20 connected modules
- [[target-repo_scripts|scripts/]] — 129 files, 16 connected modules
- [[target-repo_scripts_contracts|scripts/contracts/]] — 47 files, 8 connected modules
- [[target-repo_shared|shared/]] — 55 files, 8 connected modules
- [[target-repo_src|src/]] — 46 files, 25 connected modules
- [[target-repo_src_infrastructure|src/infrastructure/]] — 168 files, 27 connected modules
- [[target-repo_src_modules|src/modules/]] — 301 files, 21 connected modules
- [[target-repo_src_modules_account|src/modules/account/]] — 220 files, 20 connected modules
- [[target-repo_src_modules_account_controllers|src/modules/account/controllers/]] — 44 files, 6 connected modules
- [[target-repo_src_modules_cart|src/modules/cart/]] — 83 files, 14 connected modules
- [[target-repo_src_modules_delivery|src/modules/delivery/]] — 102 files, 16 connected modules
- [[target-repo_src_modules_inventory|src/modules/inventory/]] — 71 files, 12 connected modules
- [[target-repo_src_modules_invoicing|src/modules/invoicing/]] — 60 files, 16 connected modules
- [[target-repo_src_modules_locales|src/modules/locales/]] — 57 files, 7 connected modules
- [[target-repo_src_modules_notes|src/modules/notes/]] — 54 files, 9 connected modules
- [[target-repo_src_modules_notifications|src/modules/notifications/]] — 41 files, 10 connected modules
- [[target-repo_src_modules_observability|src/modules/observability/]] — 44 files, 9 connected modules
- [[target-repo_src_modules_orders|src/modules/orders/]] — 160 files, 16 connected modules
- [[target-repo_src_modules_payments|src/modules/payments/]] — 129 files, 17 connected modules
- [[target-repo_src_modules_products|src/modules/products/]] — 79 files, 15 connected modules
- [[target-repo_src_modules_returns|src/modules/returns/]] — 94 files, 13 connected modules
- [[target-repo_src_modules_tasks|src/modules/tasks/]] — 69 files, 14 connected modules
- [[target-repo_src_modules_users|src/modules/users/]] — 97 files, 21 connected modules
- [[target-repo_src_modules_webhooks|src/modules/webhooks/]] — 72 files, 11 connected modules
- [[target-repo_src_modules_zammad|src/modules/zammad/]] — 40 files, 8 connected modules
- [[target-repo_ROOT|/ (repository root)]] — 637 files, 25 connected modules
