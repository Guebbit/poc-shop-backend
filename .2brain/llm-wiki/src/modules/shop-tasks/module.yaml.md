---
source: src/modules/shop-tasks/module.yaml
source_sha256: 4d9192cb9f74d4c29fbff16cdef4c76be59a2d87fb74e0d094c7ae1fd5b0b3e4
context_sha256: 41bbfea24dcdfaa7b36c40093986a25416daa7edc63c79ecfdf3ff3d83e73656
generated_at: 2026-12-14T14:09:29.123628+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/module.yaml

## Purpose
Declares the `shop-tasks` module's metadata: its summary, subdomain, tags, the modules it depends on, and the scheduled jobs it runs. The module is the shop's side of the helpdesk. It opens to-dos for payment, stock or delivery situations that need a person, writes buyer messages and staff work notices, and sends the staff digest.

## Key elements
- **`summary`**: one-line description of the module's role.
- **`subdomain: supporting`** and **`tags: [tier:shop]`**: classification of the module.
- **`dependsOn`**: 13 modules, each with an inline comment giving the reason (see Relationships).
- **`jobs.sweepStaffDigest`** (`sweep:staff-digest`): runs daily at `30 6 * * *`. It rewrites the staff summary rows and mails each person the overdue ones that appeared or grew. The rows cover:
  - transfers due
  - unshipped orders
  - undecided returns
  - open holds
  - missing tracking codes
  - undelivered parcels
  - stale refunds
  - low stock
- **`jobs.sweepStaffWeekly`** (`sweep:staff-weekly`): runs Mondays at `30 6 * * 1`. It rewrites the late-preorder summary row for staff who edit orders, and mails it when it appeared or grew. It sets `staleAfter: 1213200` seconds, which is two weekly runs (14 days) plus an hour.

## Relationships
- **`module.ts`**, **`openapi.yaml`** and **`frontend-links.yaml`** sit alongside this file in the module directory. The file's content does not show how they use it.
- **Event subscriptions**: the `dependsOn` comments say the module subscribes to events from `cart`, `delivery`, `inventory`, `orders`, `payments`, `returns`, `stock-alerts` and `wishlist`.
- **Digest counts**: `delivery` (parcels), `inventory` (low stock), `orders`, `payments` (stale refunds) and `returns`.
- **Other dependencies**:
  - `notifications`: writes buyer messages, staff notices and digest rows.
  - `tasks`: opens and clears the to-dos.
  - `users`: tells who can act today, for the digest.
  - `shop`: supplies the shop's country, which decides who owes a delay-consent reminder.
  - `products`: names the product of a stock movement whose outcome is unknown.
  - `delivery` and `payments`: also used to name the order of a fulfillment order or a payment.

## Notes
- `payments` decides which refunds are owed and whether any dispute kept money. This module only words the message.
- The weekly job's `staleAfter` comment says the value allows for the lease and a late run.
