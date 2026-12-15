---
source: src/modules/zammad/services/export-section.ts
source_sha256: d4698d57551070955489b533a539e9d963627a1c97bbcb1aa1dc10ba026f5f80
context_sha256: 01f611ea8023ecd610624859cf1eb3cf4cf3b098a8e426a6170a0c28b7eb3177
generated_at: 2026-12-14T15:09:11.223414+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/zammad/services/export-section.ts

## Purpose
Builds the Zammad (help desk) half of a person's account data export (GDPR Art. 15 and 20). It reads Zammad live through its API on every export (no caching) and returns the person's customers, their tickets, all articles (internal notes included, staff authors omitted), and the files the customer themselves sent. If Zammad cannot be read, the error propagates so the whole export fails, since a partial export must never look complete.

## Key elements
- `collectZammadCopy(subject)`: the sole entry point. Returns `ExportCustomer[]`, or `undefined` when `zammadSettings()` returns nothing (module inert). For each customer id it fetches the user, skips it if Zammad no longer has it, then loads tickets and articles and assembles the wire-shape result.
- `ExportCustomer` / `ExportTicket` / `ExportArticle` / `ExportAttachment`: exported wire-shape types for the export payload.
- `customerIdsOf`: resolves which Zammad customers are this person. It combines the mapped customer from `findCustomer(subject.userId)` with every Zammad user found by email, the latter only when `subject.emailVerified`. Results are deduplicated.
- `ticketsOf`: searches all tickets by `customer_id` and then filters client-side to rows whose `customer_id` matches, in case Zammad ignores the search condition.
- `exportArticle`: shapes one article. `from`/`to`/`cc` and attachments are included only when `sender === 'Customer'`.
- `attachmentsOf`: downloads an article's attachments sequentially and base64-encodes them. Content type comes from `preferences['Mime-Type']` or `['Content-Type']`.
- `present(key, value)`: spreads a field only when it has a value, so the export never carries `null`.
- `ATTACHMENTS_TOTAL_CAP_BYTES` (64 MiB) and `AttachmentBudget`: a per-export running total of downloaded bytes. The remaining budget is passed to `downloadAttachment` for each file.

## Relationships
- `src/kernel/registry.ts`: supplies the `PersonalDataSubject` type (`userId`, `email`, `emailVerified`) that describes who the export is about.
- `src/modules/zammad/client.ts`: provides the API calls (`getUser`, `findUsersByEmail`, `searchAllTickets`, `listArticles`, `downloadAttachment`) and the `ZammadArticle` / `ZammadTicket` types. The one-file size cap lives there.
- `src/modules/zammad/config.ts`: `zammadSettings()` supplies the connection settings, and a falsy result makes the section absent.
- `src/modules/zammad/repository.ts`: `findCustomer` maps a local user id to a Zammad user id.
- `src/modules/zammad/services/personal-data.ts`: not imported here, so no interaction is visible in this file.

## Notes
- The export is built in memory, and base64 adds about a third to the size. This is why the total attachment cap exists. Exceeding it throws a plain `Error` and fails the whole export.
- All requests are sequential (customers, tickets, articles, attachments), which favors bounded memory over speed.
- Internal notes are exported (`internal` flag kept), but `from`/`to`/`cc` and attachments are dropped for anything not sent by the customer.
- Unverified emails are not searched in Zammad. Only the mapped customer is used in that case.
- The module docs are at `docs/modules/zammad.md#export`.
