---
tags:
  - 2brain
  - 2brain/index
  - project/target-repo
type: index
modules: 30
updated: 2026-12-14T16:59:58.523901+00:00
---

# target-repo

`target-repo` appears to be a modular e-commerce backend: its core code in `src/` is split into business domain modules under `src/modules/` (account, cart, orders, payments, products, inventory, delivery, invoicing, returns, users, webhooks, and others), with cross-cutting plumbing in `src/infrastructure/`. Supporting material sits alongside it: `docs/` (including `docs/modules/` and `docs/understand/`), `scenarios/`, `scripts/` (with `scripts/contracts/`), `shared/`, and `docker/` for container setup. The repository root also holds a large number of files, likely configuration and tooling.

## Module map
```mermaid
flowchart LR
<<<<<<< HEAD
    m_docker["docker/<br/>46 files"]
    m_docs["docs/<br/>79 files"]
    m_docs_modules["docs/modules/<br/>64 files"]
    m_docs_understand["docs/understand/<br/>88 files"]
    m_scenarios["scenarios/<br/>57 files"]
    m_scripts["scripts/<br/>124 files"]
=======
    m_docker_observability["docker/observability/<br/>24 files"]
    m_docs_modules["docs/modules/<br/>22 files"]
    m_docs_operate["docs/operate/<br/>38 files"]
    m_docs_reference["docs/reference/<br/>21 files"]
    m_docs_understand["docs/understand/<br/>65 files"]
    m_docs_understand_defences["docs/understand/defences/<br/>21 files"]
    m_k8s["k8s/<br/>23 files"]
    m_scenarios["scenarios/<br/>36 files"]
    m_scripts["scripts/<br/>93 files"]
    m_scripts_audit["scripts/audit/<br/>29 files"]
>>>>>>> core
    m_scripts_contracts["scripts/contracts/<br/>47 files"]
    m_shared["shared/<br/>52 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_src_modules["src/modules/<br/>267 files"]
    m_src_modules_account["src/modules/account/<br/>221 files"]
    m_src_modules_account_controllers["src/modules/account/controllers/<br/>44 files"]
    m_src_modules_cart["src/modules/cart/<br/>82 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_src_modules_inventory["src/modules/inventory/<br/>70 files"]
    m_src_modules_invoicing["src/modules/invoicing/<br/>59 files"]
    m_src_modules_locales["src/modules/locales/<br/>58 files"]
    m_src_modules_notes["src/modules/notes/<br/>54 files"]
    m_src_modules_notifications["src/modules/notifications/<br/>41 files"]
    m_src_modules_observability["src/modules/observability/<br/>44 files"]
    m_src_modules_orders["src/modules/orders/<br/>159 files"]
    m_src_modules_payments["src/modules/payments/<br/>125 files"]
    m_src_modules_products["src/modules/products/<br/>80 files"]
    m_src_modules_returns["src/modules/returns/<br/>94 files"]
    m_src_modules_tasks["src/modules/tasks/<br/>69 files"]
    m_src_modules_users["src/modules/users/<br/>96 files"]
    m_src_modules_webhooks["src/modules/webhooks/<br/>72 files"]
<<<<<<< HEAD
    m_src_modules_zammad["src/modules/zammad/<br/>40 files"]
    m_root["/ (repository root)<br/>630 files"]
    m_docs_understand --- m_src_infrastructure
    m_scenarios --- m_scripts
=======
    m_root["/ (repository root)<br/>570 files"]
>>>>>>> core
    m_scenarios --- m_src
    m_scenarios --- m_src_infrastructure
    m_scenarios --- m_src_modules
    m_scenarios --- m_src_modules_account
    m_scenarios --- m_src_modules_cart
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
<<<<<<< HEAD
    m_scripts --- m_src_modules_users
    m_scripts_contracts --- m_src_infrastructure
    m_shared --- m_src_infrastructure
=======
    m_scripts_contracts --- m_src
    m_scripts_contracts --- m_src_infrastructure_adapters
    m_shared --- m_src
    m_shared --- m_src_modules_account
    m_shared --- m_src_modules_users
>>>>>>> core
    m_src --- m_src_infrastructure
    m_src --- m_src_modules
    m_src --- m_src_modules_account
    m_src --- m_src_modules_cart
    m_src --- m_src_modules_delivery
    m_src --- m_src_modules_inventory
    m_src --- m_src_modules_invoicing
    m_src --- m_src_modules_notes
    m_src --- m_src_modules_orders
    m_src --- m_src_modules_payments
    m_src --- m_src_modules_products
    m_src --- m_src_modules_returns
    m_src --- m_src_modules_tasks
    m_src --- m_src_modules_users
    m_src_infrastructure --- m_src_modules
    m_src_infrastructure --- m_src_modules_account
<<<<<<< HEAD
    m_src_infrastructure --- m_src_modules_cart
    m_src_infrastructure --- m_src_modules_delivery
    m_src_infrastructure --- m_src_modules_inventory
    m_src_infrastructure --- m_src_modules_invoicing
=======
    m_src_infrastructure --- m_src_modules_account_services
    m_src_infrastructure --- m_src_modules_api_keys
>>>>>>> core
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
<<<<<<< HEAD
    m_src_infrastructure --- m_src_modules_zammad
    m_src_modules --- m_src_modules_account
    m_src_modules --- m_src_modules_cart
    m_src_modules --- m_src_modules_delivery
    m_src_modules --- m_src_modules_invoicing
    m_src_modules --- m_src_modules_orders
    m_src_modules --- m_src_modules_payments
    m_src_modules --- m_src_modules_products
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

_102 lower-traffic connection(s) hidden to keep the diagram readable._

## Modules
- [[target-repo_docker|docker/]] — 46 files, 2 connected modules
- [[target-repo_docs|docs/]] — 79 files, 6 connected modules
- [[target-repo_docs_modules|docs/modules/]] — 64 files, 1 connected module
- [[target-repo_docs_understand|docs/understand/]] — 88 files, 8 connected modules
- [[target-repo_scenarios|scenarios/]] — 57 files, 20 connected modules
- [[target-repo_scripts|scripts/]] — 124 files, 16 connected modules
- [[target-repo_scripts_contracts|scripts/contracts/]] — 47 files, 8 connected modules
- [[target-repo_shared|shared/]] — 52 files, 8 connected modules
- [[target-repo_src|src/]] — 46 files, 25 connected modules
- [[target-repo_src_infrastructure|src/infrastructure/]] — 167 files, 27 connected modules
- [[target-repo_src_modules|src/modules/]] — 267 files, 21 connected modules
- [[target-repo_src_modules_account|src/modules/account/]] — 221 files, 21 connected modules
- [[target-repo_src_modules_account_controllers|src/modules/account/controllers/]] — 44 files, 5 connected modules
- [[target-repo_src_modules_cart|src/modules/cart/]] — 82 files, 14 connected modules
- [[target-repo_src_modules_delivery|src/modules/delivery/]] — 102 files, 17 connected modules
- [[target-repo_src_modules_inventory|src/modules/inventory/]] — 70 files, 12 connected modules
- [[target-repo_src_modules_invoicing|src/modules/invoicing/]] — 59 files, 16 connected modules
- [[target-repo_src_modules_locales|src/modules/locales/]] — 58 files, 7 connected modules
- [[target-repo_src_modules_notes|src/modules/notes/]] — 54 files, 10 connected modules
- [[target-repo_src_modules_notifications|src/modules/notifications/]] — 41 files, 8 connected modules
- [[target-repo_src_modules_observability|src/modules/observability/]] — 44 files, 8 connected modules
- [[target-repo_src_modules_orders|src/modules/orders/]] — 159 files, 16 connected modules
- [[target-repo_src_modules_payments|src/modules/payments/]] — 125 files, 17 connected modules
- [[target-repo_src_modules_products|src/modules/products/]] — 80 files, 15 connected modules
- [[target-repo_src_modules_returns|src/modules/returns/]] — 94 files, 12 connected modules
- [[target-repo_src_modules_tasks|src/modules/tasks/]] — 69 files, 12 connected modules
- [[target-repo_src_modules_users|src/modules/users/]] — 96 files, 20 connected modules
- [[target-repo_src_modules_webhooks|src/modules/webhooks/]] — 72 files, 9 connected modules
- [[target-repo_src_modules_zammad|src/modules/zammad/]] — 40 files, 8 connected modules
- [[target-repo_ROOT|/ (repository root)]] — 630 files, 25 connected modules
=======
    m_src_infrastructure_adapters --- m_src_infrastructure_http
    m_src_infrastructure_adapters --- m_src_modules_access
    m_src_infrastructure_adapters --- m_src_modules_account
    m_src_infrastructure_adapters --- m_src_modules_account_controllers
    m_src_infrastructure_adapters --- m_src_modules_account_services
    m_src_infrastructure_adapters --- m_src_modules_api_keys
    m_src_infrastructure_adapters --- m_src_modules_audit_logs
    m_src_infrastructure_adapters --- m_src_modules_locales
    m_src_infrastructure_adapters --- m_src_modules_notes
    m_src_infrastructure_adapters --- m_src_modules_observability
    m_src_infrastructure_adapters --- m_src_modules_users
    m_src_infrastructure_adapters --- m_src_modules_users_services
    m_src_infrastructure_adapters --- m_src_modules_webhooks
    m_src_infrastructure_http --- m_src_modules_access
    m_src_infrastructure_http --- m_src_modules_account
    m_src_infrastructure_http --- m_src_modules_account_services
    m_src_infrastructure_http --- m_src_modules_api_keys
    m_src_infrastructure_http --- m_src_modules_notes
    m_src_infrastructure_http --- m_src_modules_observability
    m_src_infrastructure_http --- m_src_modules_users
    m_src_infrastructure_http --- m_src_modules_webhooks
    m_src_modules_access --- m_src_modules_account
    m_src_modules_access --- m_src_modules_users
    m_src_modules_account --- m_src_modules_account_services
    m_src_modules_account --- m_src_modules_users
    m_src_modules_account --- m_src_modules_webhooks
    m_src_modules_users --- m_src_modules_webhooks
```

_68 lower-traffic connection(s) hidden to keep the diagram readable._

## Modules
- [[target-repo_docker_observability|docker/observability/]] — 24 files, 1 connected module
- [[target-repo_docs_modules|docs/modules/]] — 22 files, 5 connected modules
- [[target-repo_docs_operate|docs/operate/]] — 38 files, 5 connected modules
- [[target-repo_docs_reference|docs/reference/]] — 21 files, 5 connected modules
- [[target-repo_docs_understand|docs/understand/]] — 65 files, 6 connected modules
- [[target-repo_docs_understand_defences|docs/understand/defences/]] — 21 files, 5 connected modules
- [[target-repo_k8s|k8s/]] — 23 files, 2 connected modules
- [[target-repo_scenarios|scenarios/]] — 36 files, 13 connected modules
- [[target-repo_scripts|scripts/]] — 93 files, 14 connected modules
- [[target-repo_scripts_audit|scripts/audit/]] — 29 files, 5 connected modules
- [[target-repo_scripts_contracts|scripts/contracts/]] — 47 files, 8 connected modules
- [[target-repo_shared|shared/]] — 26 files, 12 connected modules
- [[target-repo_shared_rules|shared/rules/]] — 27 files, 4 connected modules
- [[target-repo_src|src/]] — 64 files, 20 connected modules
- [[target-repo_src_infrastructure|src/infrastructure/]] — 94 files, 19 connected modules
- [[target-repo_src_infrastructure_adapters|src/infrastructure/adapters/]] — 36 files, 22 connected modules
- [[target-repo_src_infrastructure_http|src/infrastructure/http/]] — 33 files, 18 connected modules
- [[target-repo_src_modules_access|src/modules/access/]] — 21 files, 14 connected modules
- [[target-repo_src_modules_account|src/modules/account/]] — 182 files, 17 connected modules
- [[target-repo_src_modules_account_controllers|src/modules/account/controllers/]] — 44 files, 8 connected modules
- [[target-repo_src_modules_account_services|src/modules/account/services/]] — 36 files, 12 connected modules
- [[target-repo_src_modules_api-keys|src/modules/api-keys/]] — 34 files, 11 connected modules
- [[target-repo_src_modules_audit-logs|src/modules/audit-logs/]] — 23 files, 8 connected modules
- [[target-repo_src_modules_locales|src/modules/locales/]] — 55 files, 8 connected modules
- [[target-repo_src_modules_notes|src/modules/notes/]] — 53 files, 10 connected modules
- [[target-repo_src_modules_observability|src/modules/observability/]] — 44 files, 11 connected modules
- [[target-repo_src_modules_users|src/modules/users/]] — 72 files, 16 connected modules
- [[target-repo_src_modules_users_services|src/modules/users/services/]] — 21 files, 10 connected modules
- [[target-repo_src_modules_webhooks|src/modules/webhooks/]] — 72 files, 13 connected modules
- [[target-repo_ROOT|/ (repository root)]] — 570 files, 26 connected modules
>>>>>>> core
