---
source: src/modules/zammad/module.yaml
source_sha256: 4e40a83d80b8e9c146993edef7bca44fc1b358f949d2adcd81236f4b7d0f1c1e
context_sha256: dfdbe2e397aa412193fef368441698b40e70228bad94c92b1cb044d6d0a837ad
generated_at: 2026-12-19T12:28:59.238364+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/module.yaml

## Purpose
Module manifest for the optional Zammad help-desk integration. It hands contact-form messages to a self-hosted Zammad and keeps Zammad's copy of a customer within the site's erasure, export and profile rules. It declares the module's summary, subdomain, tags, dependencies and scheduled jobs.

## Key elements
- **Metadata**: `subdomain: generic`, `tags: [tier:shop]`.
- **`dependsOn`**:
  - `tasks` supplies the contact seam (the port this module installs) and the to-do that a failed hand-over falls back to.
  - `users` supplies the signed-in sender's verified address and the profile this module keeps current.
  - `account` supplies how long an erase-job row is kept, which is the erasure ledger's own window.
- **Jobs**:
  - `sweepZammadContacts` (`sweep:zammad-contacts`, every minute, `staleAfter: 1800`)
    - Creates a Zammad ticket for each contact message that is due.
    - Retries follow the outbox's backoff.
    - After the last retry, the message becomes a to-do plus a link-only mail.
    - It is the safety net behind the in-process nudge sent after the `202`. Rows are claimed with a lease.
  - `sweepZammadProfiles` (`sweep:zammad-profiles`, every 5 minutes, `staleAfter: 1800`)
    - Overwrites the Zammad customer of each account whose profile changed with the account's current address.
    - A change Zammad refuses for good is logged and dropped.
  - `sweepZammadErasures` (`sweep:zammad-erasures`, every minute, `staleAfter: 1800`)
    - Files a data-privacy deletion task for an erased account's Zammad customer.
    - Polls the task until Zammad reports it `completed`.
    - A failed or unfinished task raises the alert.
  - `reapZammadRetention` (`reap:zammad-retention`, daily at `25 2 * * *`)
    - Files deletion tasks for tickets whose last customer contact is past the retention window.
    - Also files them for customers left with no tickets, and for suspected-spam tickets after 30 days.

## Relationships
- `src/modules/zammad/module.ts` is the implementation side. The job keys declared here correspond to the sweepers and reaper that the module code runs.
- `src/modules/zammad/alerts.yaml` is the sibling manifest. The erasure job's "raises the alert" refers to the alerting configuration for this module.
- `src/modules/users/asyncapi.domain-events.yaml` belongs to the `users` module, which this module depends on for the sender's address and for profile changes. The profile sweep keeps Zammad in step with those changes.

## Notes
- The contact sweep, the erasure sweep and the retention reaper are not otherwise explained by the manifest. The comments describe the first two as idempotent because rows are claimed with a lease.
- The retention reaper runs at 02:00 with a minute offset, in the same stagger the other reapers use.
- `reapZammadRetention` has no `staleAfter`. The three sweep jobs each set it to 1800.
