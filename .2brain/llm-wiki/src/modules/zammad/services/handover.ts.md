---
source: src/modules/zammad/services/handover.ts
source_sha256: 31362e73d3e12203937473c4a807837ed73f624df4059693f70f3f6fc786ba10
context_sha256: 8a6ccfd78eceb9009437ccfc903b06537936229e6ca97e825251d8ffcc617836
generated_at: 2026-12-14T15:09:22.628142+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/handover.ts

## Purpose
Implements the "hand-over" of a contact message to Zammad as a ticket, so the visitor's request never waits on Zammad. `accept` stores a pending row and nudges. A sweep (and the nudge) claims a row, sends it, and either deletes it (the ticket exists) or reschedules it using the outbox's backoff. After the last retry the message falls back to basic mode: a to-do plus a link-only mail. See `docs/modules/zammad.md#the-hand-over`.

## Key elements
- `STAFF_PAGES` — the `user` link row from `tasks`' `frontend-links.yaml`, used to build an account link on tickets.
- `PASS_LIMIT` (100) — the most rows one pass hands over, so a backlog cannot hold a long job.
- `Sender` / `senderOf(row)` — applies the signed-in-sender rule. An account is linked only if the sender was signed in AND the typed address equals the account's verified address. Otherwise the message is keyed by the typed address alone. If the account no longer exists, the result is `{ erased: true }`.
- `accountIsGone(userId)` — the shared "was it erased?" check, via `userService.getById`.
- `sendTicket(row, sender)` — creates the ticket through `createTicket`, passing `requestRef` (the row id), `senderVerified`, an optional `accountLink`, and the `suspectedSpam` flag. If the row is `unclear` (an earlier attempt's outcome is unknown), it first looks up `findTicketByRef` and adopts the found ticket. An adopted spam ticket is passed to `finishSpamTicket` again.
- `settleLostRow(row, sender, ticket)` — handles a row that was already gone when the ticket was filed. It queues a race erasure (`queueRaceErasure`) only when the evidence points to an erasure. Otherwise it logs and erases nothing.
- `settle(row, sender, ticket)` — deletes the row by id, then calls `upsertCustomer` for a linked sender. A row already gone means `settleLostRow` runs instead. Logs an error if the ticket answer carries no `request_ref`.
- `categoryOf` — narrows the stored category back to the `TaskCategory` enum, dropping unknown values.
- `dropErasedContact(row)` — for an account erased before filing: files nothing and deletes the row. If an earlier attempt was `unclear`, it finds the ticket by ref and asks Zammad to delete that ticket via `fileDataPrivacyTask`.
- `retryLater(row, attempts, unclear)` — reschedules the row with `nextAttemptAt` set from `outboxBackoffMs(attempts)`, using the row's lease token.
- `fallBack(row)` — after the last retry, checks `holdsContact` first and returns if the row is no longer held. If the account was erased, it drops the contact. Otherwise it hands the message back to basic mode through `taskService.create`. The row becomes a tombstone (`tombstoneContact`) counted by the fallback alert. Part of this function lies beyond the visible content.

## Relationships
- `../client` — `createTicket`, `findTicketByRef`, `finishSpamTicket`, `fileDataPrivacyTask`, `ZammadRequestError`, `CreatedTicket`.
- `../config` — `zammadEnabled`, `zammadSettings`.
- `../repository` (and `../model`'s `ZammadContactDocument`) — pending-row operations: `addPendingContact`, `claimDueContact`, `deleteContactById`, `holdsContact`, `rescheduleContact`, `tombstoneContact`, `upsertCustomer`, `hasEraseJobForEmail`.
- `./erase-job` — `queueRaceErasure` queues deletion of a customer created in an erasure race.
- `@modules/users` (`userService`) — looks up accounts to apply the sender rule and detect erasure.
- `@modules/tasks` (`taskService`, `ContactMessage`) — files the fallback to-do.
- `@kernel/outbox` / `@kernel/config` — `outboxBackoffMs` and `outboxConfig` supply the retry backoff.
- `@infrastructure/http/frontend-link` — `frontendLink`, `linkTemplate`, `ownLinkRows` build the account link, with the default locale from `@infrastructure/i18n`.
- `@infrastructure/persistence/normalize-email` — `normalizeEmail` compares the account email to the typed address.
- `@infrastructure/adapters/logger` — warnings and errors on erasure races and missing `request_ref`.

## Notes
- Erasure safety runs throughout. A customer is deleted only when it is the erased person's. A signed-in sender who typed someone else's address made a stranger's customer, which is never queued for deletion (`settleLostRow` logs an error instead). A guest row's erasure requires an erase job holding its address.
- A ticket is looked up by `row.email`, never by a stored customer mapping, because the id may be dead or a stranger's after a restore.
- `unclear` marks a lost attempt that may have created a ticket. It drives find-before-create and spam re-finishing.
- Fallback skips rows already deleted by an erasure, so an erased person's words never come back as a to-do.
