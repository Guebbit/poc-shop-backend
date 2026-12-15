---
source: src/modules/stock-alerts/module.yaml
source_sha256: a0b2a4af087bd6fbe6fa0112d1b567faabf68aa41aa018fc578cf05587d781b2
context_sha256: 359ef0959549b17f33b77956626b93713a00428a691a1d9498c29d7b61368b9d
generated_at: 2026-12-14T14:19:51.527529+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/module.yaml

## Purpose
Declarative manifest for the `stock-alerts` module, which handles back-in-stock requests: a signed-in buyer asks to be notified once when a product they cannot order becomes orderable again. It declares the module's metadata, its dependencies on other modules, and its scheduled job.

## Key elements
- `summary`: one-line description of the module's purpose.
- `subdomain: supporting` and `tags: [tier:shop]`: classification of the module.
- `dependsOn`:
  - `products`: a request names a product; its page and title are used in the mail.
  - `inventory`: the availability read. It refuses notify-me unless the product is out of stock, and the sweep also queries it.
  - `users`: the mail goes to the account's own address and language.
- `jobs.sweepStockAlerts`:
  - Job name `sweep:stock-alerts`.
  - Schedule `*/5 * * * *` (every 5 minutes).
  - `staleAfter: 3600`.
  - Answers waiting requests for products that are no longer out of stock, asking inventory's availability read 100 products at a time.

## Relationships
- `module.ts` is the sibling TypeScript file for this module. The job and dependencies declared here presumably correspond to it, but the YAML itself does not show how.
- `asyncapi.domain-events.yaml` is a sibling in the same module directory. The manifest does not reference it directly.

## Notes
- The sweep exists because nothing announces a restock to this module. Polling is how it notices one, and 5 minutes is considered soon enough for a courtesy mail.
- The sweep is idempotent: an answered request is deleted.
- The meaning of `staleAfter: 3600` is not explained in the file. The value is 3600, likely seconds.
