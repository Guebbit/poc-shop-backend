---
source: src/modules/zammad/services/index.ts
source_sha256: 145979a26aec39c8f5919e3de4dd924076158430b5bcf2df5eb3137efae8b489
context_sha256: 7f63594247448488b850e4b79dfd502f3912ef74582dcf1bfb8c555cbd6b34c7
generated_at: 2026-12-14T15:09:31.627219+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/index.ts

## Purpose
Barrel file that assembles the Zammad module's services into one object, `zammadService`. Each use case lives in its own file, and this file re-exposes them through a single surface. The module's jobs, port and hooks call through that surface.

## Key elements
- `zammadService`: the only export. It is a plain object that groups these functions:
  - Hand-over (from `./handover`): `acceptContact`, `settleHandovers`, `sweepContacts`.
  - Profile sync (from `./profile-sync`): `onProfileChanged`, `sweepProfiles`.
  - Personal data (from `./personal-data`): `collectPersonalData`, `erasePersonalData`.
  - Erase job (from `./erase-job`): `sweepErasures`, `replayErasures`.
  - Retention (from `./retention`): `reapRetention`.
  - Field setup (from `./setup`): `setupTicketFields`.

## Relationships
- Imports from the sibling service files `handover.ts`, `profile-sync.ts`, `personal-data.ts`, `erase-job.ts`, `retention.ts` and `setup.ts`. It adds no logic of its own.
- The module doc comment also names `./export-section` as part of the personal-data area. This file does not import it.
- Consumers among the listed neighbors include `src/modules/zammad/jobs.ts`, `module.ts` and `index.ts`. The ops scripts `zammad-replay-erasures.ts` and `zammad-setup.ts` are related too, which fits the `replayErasures` and `setupTicketFields` entries. The integration tests (`customer-mapping`, `dedup`, `erase-race`) and `src/modules/zammad/tests/harness.ts` are also related. The file content does not show how each of them uses the service.

## Notes
- To add a service function, implement it in its use-case file, then import it here and add it to `zammadService`.
- The doc comment points to `docs/modules/zammad.md#the-hand-over` for the hand-over design.
