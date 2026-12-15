---
source: src/modules/users/services/reaper.ts
source_sha256: 26e27dab54ae002b4cb78f104618506c0b18569151dc551136a7019edaecd678
context_sha256: 2f44ad63f0331c89f52b0763b131366e14cc2bd7a401af1ee09c7bceb91463da
generated_at: 2026-12-14T14:40:53.198696+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/reaper.ts

## Purpose
Provides the user-side reads for the inactivity reaper (`reap:inactive-accounts`), one per stage. Each read fetches candidate accounts from the user repository and then removes anyone who holds a staff role, so the reaper only ever acts on customer accounts. It also runs the personal-data minimisation stage.

## Key elements
- `findInactiveUnwarned(cutoff)`: accounts inactive past the warning threshold that have never been warned (stage 1).
- `findWarnedStillInactive(warnedBefore)`: accounts warned before the given date and not active since (soft-delete stage).
- `findReaperSoftDeletedPastGrace(cutoff)`: accounts the reaper soft-deleted that are past their own grace window (hard-delete stage).
- `minimiseInactiveBefore(cutoff)`: the minimise stage. It processes every candidate and returns `{ minimised, failed }`. A failure on one account is logged and does not stop the others.
- `customersOnly` (private): filters candidates through `accessService.staffHoldersAmong`, dropping any account that holds a staff role.
- `findInactiveUnminimised` (private): candidates for minimisation, also filtered by `customersOnly`.
- `minimiseInactive` (private): runs every `personalDataMinimisers()` hook for one account, then calls `userRepository.markInactivityMinimised(id, new Date())`.

## Relationships
- `../repository` (`userRepository`): source of all candidate queries (`findInactiveUnwarned`, `findWarnedStillInactive`, `findReaperSoftDeletedPastGrace`, `findInactiveUnminimised`) and the `markInactivityMinimised` stamp.
- `@modules/access` (`accessService`): `staffHoldersAmong` identifies staff accounts to exclude.
- `../erasure-registry`: `personalDataMinimisers()` supplies the per-module minimise hooks.
- `@infrastructure/adapters/logger`: used to log per-account minimisation failures.
- `../model`: supplies the `UserDocument` type.

## Notes
- Staff are excluded on purpose. An employee's account ends when a person decides their employment has ended, not because of inactivity. The tenant's only administrator would otherwise be deleted after a long holiday.
- The minimised stamp is written only after every hook succeeds. A failed account is therefore found again on the next run.
- Minimisation is sequential, one account at a time and one hook at a time.
