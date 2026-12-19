---
source: src/modules/inventory/module.yaml
source_sha256: 25699e8d4eeab619f5c5a013f0120d7d74fe3100cd7cde38bf25f445722a7493
context_sha256: 2cdd229e20b420c57384db7fba2e6dd92ad97c80f08289f3504c8de15b7f8578
generated_at: 2026-12-19T11:30:51.759763+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/module.yaml

## Purpose
Declares the metadata for the `inventory` module: its summary ("The only writer of stock in the application"), its subdomain classification, tags, module dependencies, and a scheduled background job that clears stale checkout holds.

## Key elements
- `summary`: states that this module is the sole writer of stock.
- `subdomain: supporting`: classifies the module as a supporting subdomain.
- `tags: [tier:shop]`: tags the module as belonging to the shop tier.
- `dependsOn`:
  - `products`: used for a shortfall's title and for the terms the availability read judges.
  - `shop`: supplies the calendar on which a preorder's release day is answered.
- `jobs.sweepReservations`:
  - `name: sweep:reservations`
  - `schedule: '*/5 * * * *'`: runs every 5 minutes.
  - `staleAfter: 1800`
  - Drains every stale checkout hold in batches of 200 and cancels the order behind each.

## Relationships
The neighbors `alerts.yaml`, `asyncapi.domain-events.yaml` and `module.ts` sit in the same module directory. This file doesn't reference them directly, so any further link between them is not visible here.

## Notes
- A comment explains the 5-minute cadence: it is well inside both the card payment window and the 168-hour bank-transfer window.
- The `dependsOn` entries are commented with the specific reason each dependency exists, so keep those comments current when changing them.
