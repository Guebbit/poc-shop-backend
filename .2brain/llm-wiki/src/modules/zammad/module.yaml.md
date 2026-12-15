---
source: src/modules/zammad/module.yaml
source_sha256: 4e40a83d80b8e9c146993edef7bca44fc1b358f949d2adcd81236f4b7d0f1c1e
context_sha256: 5db6d0f0099bd422d7ab97592078f58e7a7d9e8ef64381f8ff00e96545eb302f
generated_at: 2026-12-14T15:08:28.375279+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/module.yaml

## Purpose
Declarative manifest for the optional Zammad help-desk module. It describes a self-hosted Zammad integration that receives contact-form messages as tickets and keeps Zammad's copy of a customer consistent with the site's erasure, export and profile rules. It declares the module's summary, dependencies, and the scheduled background jobs.

## Key elements
- **Metadata**: `subdomain: generic`, `tags: [tier:shop]`.
- **`dependsOn`**:
  - `tasks`: the contact seam (the port this module installs) and the to-do used as the fallback when a hand-over fails.
  - `users`: the signed-in sender's verified address, and the profile it keeps current.
  - `account`: the retention window of an erase-job row, i.e. the erasure ledger's own window.
- **Jobs**:
  - `sweepZammadContacts` (`sweep:zammad-contacts`, every minute, `staleAfter: 1800`): hands due contact messages to Zammad as tickets, retrying by the outbox's backoff. After the last retry the message becomes a to-do plus a link-only mail. The in-process nudge after the `202` is the fast path. This job is the safety net for crashes, outages and retries. Rows are claimed with a lease, so it is idempotent.
  - `sweepZammadProfiles` (`sweep:zammad-profiles`, every 5 min, `staleAfter: 1800`): overwrites the Zammad customer of each account whose profile changed with the account's current address. A change Zammad refuses for good is logged and dropped.
  - `sweepZammadErasures` (`sweep:zammad-erasures`, every minute, `staleAfter: 1800`): files a data-privacy deletion task for an erased account's Zammad customer and polls it until `completed`. A task that failed or stays unfinished raises the alert. Rows are claimed with a lease.
  - `reapZammadRetention` (`reap:zammad-retention`, daily at `25 2 * * *`): files deletion tasks for tickets whose last customer contact is past the retention window, for customers left with no tickets, and for suspected-spam tickets after 30 days.

## Relationships
- `module.ts`: the module's code side. The job names declared here are what it would implement or register, and this file is the manifest it pairs with.
- `alerts.yaml`: sits alongside this manifest. The erasure sweep's description says a failed or unfinished deletion task "raises the alert", which is presumably defined there.
- `tasks`, `users`, `account`: other modules this one depends on (see `dependsOn`).

## Notes
- `staleAfter` is set to 1800 on the three sweep jobs and omitted on the daily reaper.
- The reaper runs at 02:00 in the stagger shared with the other reapers, and its minute (25) is offset from theirs.
- The contact and erasure sweeps are designed to be safely re-run, because each row is claimed with a lease.
