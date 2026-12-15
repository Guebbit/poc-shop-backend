---
source: src/modules/zammad/services/retention.ts
source_sha256: 23f655f06909bfed3433000f89c234c2536c79a833da61b7b02132f74a866623
context_sha256: 435681ea1e6711a40dcaad090d79dd02a0d0528e1806d007ca9950c37ff79f7e
generated_at: 2026-12-14T15:10:16.146166+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/retention.ts

## Purpose
The daily retention pass for Zammad. Zammad has no retention of its own, so this file measures each window itself and asks Zammad to delete expired data by filing Data Privacy tasks, the same mechanism the erase job uses. It covers three rules: old tickets, ticketless customers, and suspected spam.

## Key elements
- `reapRetention()`: the scheduled entry point.
  - Returns `{ tickets: 0, customers: 0, spam: 0 }` when `zammadSettings()` is unset.
  - Otherwise it computes the cutoffs, reaps tickets, then spam, then customers.
  - It logs the result with `logger.info`.
  - Throws if `zammad:setup` never confirmed group access (see Notes).
- `RetentionReport`: `{ tickets, customers, spam }`, the number of tasks filed per rule.
- `reapTickets(settings, condition, due)`: runs `searchAllTickets` with a condition. It files a task only for tickets the in-code `due` check confirms.
- `reapCustomers(settings, cutoff)`: pages through `listUsers`. A user is a candidate if `isPlainCustomer(user)` is true and `created_at` is before the cutoff. A candidate with no ticket (checked via `searchTickets`) gets a deletion task, and `deleteCustomerByZammadId` drops its account mapping.
- `fileOnce(settings, type, id)`: wraps `fileDataPrivacyTask`. It returns `false` when Zammad reports the task as `'queued'`.
- `SPAM_RETENTION_DAYS` (30): how long a ticket tagged `SPAM_TAG` is kept.

### Rules
- **Tickets:** the last customer contact (`last_contact_customer_at`, falling back to `created_at`, then now) is older than `NODE_ZAMMAD_RETENTION_DAYS`. The search filters on `created_at` before the cutoff, as a superset.
- **Spam:** the ticket was created more than 30 days ago and still carries `SPAM_TAG`. The tag is read back with `getTicketTags`.
- **Customers:** created before the cutoff, with only the Customer role, and no tickets.

## Relationships
- `src/modules/zammad/client.ts`: provides all Zammad HTTP calls and helpers: `fileDataPrivacyTask`, `listUsers`, `searchAllTickets`, `searchTickets`, `getTicketTags`, `isPlainCustomer`, `SPAM_TAG`, `USERS_PAGE_SIZE`, `ZammadRequestError` and the `ZammadTicket` type.
- `src/modules/zammad/config.ts`: `zammadSettings()` gives the connection settings, or a falsy value when Zammad is not configured. `zammadConfig().NODE_ZAMMAD_RETENTION_DAYS` gives the ticket and customer window.
- `src/modules/zammad/repository.ts`: `groupsVerified()` gates customer reaping. `deleteCustomerByZammadId()` removes the local account mapping.
- `src/domain-primitives/time.ts`: `DAY_MS` for the cutoff arithmetic.
- `src/infrastructure/adapters/logger.ts`: logs the completion summary.
- `src/modules/zammad/services/index.ts`: a sibling in the services folder. This file does not import it.

## Notes
- **Fire and forget:** tasks are filed, not followed. A task Zammad has not run yet answers 422 ("already queued"), which `fileOnce` treats as a skip. The pass is therefore safe to repeat.
- **Searches are only a net:** every ticket is re-checked in code before a task is filed, because Zammad may ignore a search condition.
- **Customer reaping is gated:** `groupsVerified()` must be true, meaning `zammad:setup` confirmed the integration role reads every group. A customer whose tickets sit in an unreadable group would look ticketless and be deleted.
  - Without the marker, tickets and spam are still reaped and customers are skipped (`customers` is 0).
  - The function then throws an `Error` so the alert hears of it.
- **Mapping removal:** `deleteCustomerByZammadId` runs even when the task was already queued, so no account stays mapped to a dead Zammad id.
- **Paging guard:** `reapCustomers` reads every page. If a full page contains no new user ids, it throws `ZammadRequestError('Zammad does not page its user list', false)`.
- **Failures:** Zammad read failures surface as `ZammadRequestError`, which fails the job so `ScheduledJobStale` alerts.
- More detail is in `docs/modules/zammad.md#retention`.
