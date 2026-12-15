---
source: src/modules/zammad/tests/real-zammad/adapter.contract.test.ts
source_sha256: 8b5e6ae6b5fc1f249e963fb564c16356b101d4c7957bc8e384bd9b8a30ddedf8
context_sha256: c7bcacb052bc84e666121445e7ef311b243001614d5805faa4bb41963b1bada6
generated_at: 2026-12-14T15:13:42.408455+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/tests/real-zammad/adapter.contract.test.ts

## Purpose
Contract test suite that runs the Zammad adapter against a real, booted Zammad instance. The sibling `../integration/*` tests use a stub that models assumed Zammad behavior. This file covers only the questions a real server can answer, such as whether custom fields are kept, whether the `request_ref` condition search works, how `customer_id: "guess:<email>"` behaves, and whether notification suppression works. It needs the three `NODE_TEST_ZAMMAD_*` variables from `./support.ts` and is run with `npm run test:zammad`.

## Key elements
- `describe('the Zammad adapter against a real Zammad')`: the single top-level suite. It sets up `zammad`, `integration` and `admin` settings, and a per-run `run` id (8 chars of a UUID) that is embedded in every email and `requestRef`, so cases don't collide.
- `beforeAll`: calls `ensureTicketFields(admin)` and creates a `watcher` with `makeWatcher`.
- `beforeEach`: `pointModuleAt(zammad)` directs the adapter module at the real instance.
- Ticket and customer cases:
  - `createTicket` keeps `request_ref` (`refKept`), and `findTicketByRef` finds the ticket by it. An unused ref returns `undefined`.
  - A repeated email reuses the same customer ID.
  - `updateCustomer` succeeds for a free address and rejects with status 422 (`unclear: false`) for an address another customer holds.
  - A raw `callZammad` POST of `customer: "guess:<email>"` is refused with 422. This is why the adapter sends `customer_id`.
- Suspected-spam cases:
  - The ticket is created `closed` and tagged `SPAM_TAG`. Tagging again is a no-op.
  - Notifications are checked with `notificationsSettled`. An ordinary ticket notifies the watching agents, and a spam ticket notifies nobody.
  - `searchTickets` is exercised with `ticket.tags` (`contains one`) and `ticket.created_at` (`before (absolute)`) conditions, which the retention pass relies on.
- "Lookups that need no Elasticsearch" cases:
  - `findUsersByEmail` finds a user by exact address.
  - `listUsers` exposes role names, so a customer can be told from an agent.
  - `searchAllTickets` pages past `TICKETS_PAGE_SIZE` (it creates 101 tickets, ten at a time, with a 180 s timeout).
- "Data Privacy task" cases: `fileDataPrivacyTask` answers `'queued'` for a second task on the same customer. The first task is listed with `in_process` state via `findDataPrivacyTask` and `getDataPrivacyTask`. (The file is cut off partway through this section.)

## Relationships
- `../../client`: the adapter under test. The suite imports its functions and constants (`createTicket`, `findTicketByRef`, `updateCustomer`, `callZammad`, `searchTickets`, `searchAllTickets`, the tag, user and Data Privacy helpers, `SPAM_TAG`, `TICKETS_PAGE_SIZE`).
- `../../services/setup`: `ensureTicketFields` prepares the custom ticket fields on the real instance with admin settings.
- `./support`: provides `realZammad()` (the connection from the `NODE_TEST_ZAMMAD_*` variables), `settingsFor` (integration or admin credentials), `pointModuleAt`, `makeUser`, `makeWatcher`, `notificationsSettled`, `readTicket` and the `Watcher` type.

## Notes
- An unset `NODE_TEST_ZAMMAD_*` variable fails the run rather than skipping it, because a skipped contract suite is not a green one.
- Test data is never cleaned up in the visible portion. Uniqueness comes from the `run` suffix.
- The notification test waits for earlier cases' notifications to settle before measuring. The "nobody notified" assertion then waits 10 s for the count to stay unchanged.
- The page-size test creates tickets in batches of 10 in parallel to avoid a roughly one-minute sequential run.
