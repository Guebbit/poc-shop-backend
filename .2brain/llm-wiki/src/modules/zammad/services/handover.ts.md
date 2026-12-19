---
source: src/modules/zammad/services/handover.ts
generated_at: 2026-12-19T12:29:24.828298+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/handover.ts

## Purpose
Turns a contact message into a Zammad ticket without the visitor's request waiting on Zammad. A pending row is stored, then a nudge or a sweep claims it and sends it. On success the row is deleted. On failure it is rescheduled using the outbox backoff. After the last retry the message falls back to "basic mode": a to-do plus a link-only mail. The module doc points to `docs/modules/zammad.md#the-hand-over`.

## Key elements
- `STAFF_PAGES`: the `user` link row (from `ownLinkRows('staffPages', …)`), used to build an account link on tickets.
- `PASS_LIMIT` (100): the most rows one pass hands over.
- `Sender` / `senderOf(row)`: applies the signed-in-sender rule. An account is linked only if the sender was signed in and the typed address equals the account's verified address (compared via `normalizeEmail`). Otherwise the sender is a customer keyed by the typed address alone. If the account no longer exists, it returns `{ erased: true }`.
- `accountIsGone(userId)`: checks whether an account no longer exists.
- `sendTicket(row, sender)`: creates the ticket with `createTicket`. If `row.unclear`, it first looks for an existing ticket with `findTicketByRef`. A found ticket is adopted, and a suspected-spam one is re-closed and tagged with `finishSpamTicket`. Customers are identified by email, not by stored mapping. It adds an `accountLink` only for linked senders.
- `settle(row, sender, ticket)`: logs an error if the answer has no `request_ref`. It then deletes the row by id. If the delete succeeds and the sender is linked, it calls `upsertCustomer`. If the row was already gone, it calls `settleLostRow`.
- `settleLostRow(...)`: handles the erasure race. It queues an erase job via `queueRaceErasure` only when the evidence supports it. For linked senders, the evidence is that the account is gone. For guests, it is an erase job that holds the address (`hasEraseJobForEmail`). It never queues deletion for a live account's customer, or for a customer that is a stranger's.
- `categoryOf(category)`: maps stored text back to the `TaskCategory` enum. Unknown values are dropped.
- `dropErasedContact(row)`: when the account was erased before filing, it drops the row and files nothing. If an earlier attempt was unclear, it looks up that ticket by `request_ref` and asks Zammad (`fileDataPrivacyTask`) to delete the ticket, not the customer.
- `retryLater(row, attempts, unclear)`: calls `rescheduleContact` with `nextAttemptAt` set from `outboxBackoffMs(attempts)`, guarded by the row's lease token.
- `fallBack(row)`: runs after the last retry. It proceeds only if the lease is still held (`holdsContact`). If the account was erased, it calls `dropErasedContact`, and on failure it keeps the row and reschedules. Otherwise it creates the fallback to-do through `taskService.create`. The code that finishes the fallback and tombstones the row is not shown in the visible part of the file.

## Relationships
- **`../client`**: Zammad API calls (`createTicket`, `findTicketByRef`, `finishSpamTicket`, `fileDataPrivacyTask`) and `ZammadRequestError`.
- **`../config`**: `zammadEnabled` and `zammadSettings`.
- **`../repository`**: row persistence: claim, delete, reschedule, tombstone, lease check, customer mapping, and erase-job lookup.
- **`./erase-job`**: `queueRaceErasure`.
- **`@modules/users`**: `userService` is used to look up accounts for sender linking and erasure checks.
- **`@modules/tasks`**: `taskService` and the `ContactMessage` type for the basic-mode fallback. `contact-delivery.ts` and the tasks services are related neighbors.
- **`@kernel/outbox` and `@kernel/config`**: `outboxBackoffMs` and `outboxConfig` for retry timing.
- **`@infrastructure/http/frontend-link`** and **`@infrastructure/config/shared-rules/frontend-links.ts`**: build the account link for tickets.
- **`@infrastructure/i18n`**: `getDefaultLocale` for the link's locale.
- **`@infrastructure/persistence/normalize-email`**: email comparison.
- **`@infrastructure/adapters/logger`**: structured warn and error logs.

## Notes
- A row with `unclear` set means an earlier attempt may have created a ticket, so the ticket is looked up by `request_ref` (the row id) before creating again.
- The erasure checks are deliberately conservative. Customers are deleted only when they are provably the erased person's, and an erased person's words are never refiled as a ticket or to-do.
- The `request_ref` must come back in Zammad's answer. If it does not, the code logs an instruction to run `npm run tool -- zammad:setup`.
