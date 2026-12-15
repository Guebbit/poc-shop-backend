---
source: src/modules/returns/services/notify.ts
source_sha256: 748fc45d7b9e00812ca58381cff51db5d968ecbe218a0d960701e1617a8e5e79
context_sha256: 07f9b0102d0de2c99a9b95e28aa5f7849b256ffae1d484640d717639fd4db5ce
generated_at: 2026-12-14T14:04:11.735389+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/notify.ts

## Purpose
Customer-facing mail for returns and withdrawals. It exposes listeners for this module's own domain events (`return.requested`, `return.decided`, `return.closed`) that load the return, pick the right notice, and queue an email in the buyer's language. Because the mails hang off events, they cover every way a return is opened, decided or closed. A failing mail is logged and swallowed and never undoes the return.

## Key elements
- `mailReturnRequested` – handles `return.requested`.
  - Withdrawals get an acknowledgement (`withdrawal-acknowledged`, or `withdrawal-recorded` when staff opened it). Other reasons get `return-requested`.
  - A staff-opened non-withdrawal sends nothing, because `return.decided` tells the buyer later.
  - A return born closed (`closedAt` set, never received) mails only for withdrawals. That mail has no postage line and no address.
  - Withdrawals include `returnAddress()`. Other reasons include `returnPostage` and a `remedyChoice` flag from `isGuaranteeReason`.
- `mailReturnDecided` – handles `return.decided`. The notice is `return-declined`, `return-approved`, or `return-opened` (staff-opened). Approvals include the return address. The mail carries the decline reason and message, and the date is the buyer's request date for staff-opened returns.
- `mailReturnClosed` – handles `return.closed`. It mails only if the goods were received (`receivedAt`). The notice is `return-replaced`, `return-repaired`, or `return-closed`, and it carries the refund amount and currency.
- `withReturn` (internal) – loads the return via `returnRepository.findById`, calls `send`, and catches and logs any error. It never rejects, so the relay won't redeliver the event.
- `sendNotice` (internal) – calls `mailBuyerOfOrder` on the `orderService` imported from `@modules/orders`, which supplies the order, locale and name. It builds the mail with `returnNoticeEmail`, using `order.orderNumber` as `orderRef`, and queues it with `enqueueEmail` to `order.email`.
- `decidedNoticeOf` and `closedNoticeOf` (internal) – map decision or remedy to a notice kind.

## Relationships
- `../emails` – supplies `returnNoticeEmail` and the `ReturnNoticeKind` and `ReturnNoticeInput` types.
- `../repository` and `../model` – `returnRepository` and `ReturnDocument` for loading the return.
- `../domain` – `isGuaranteeReason`.
- `@modules/orders` – provides the `orderService` used by `sendNotice` for the buyer lookup (language and name).
- `@modules/shop` – `returnAddress()` gives the address included in mails.
- `@infrastructure/adapters/mailer` – `enqueueEmail`.
- `@infrastructure/adapters/logger` – error logging in `withReturn`.
- `@kernel/events` – `DomainEventMap` types the event payloads.

## Notes
- Listeners swallow errors on purpose. A rejection would make the relay redeliver the event.
- `sendNotice` queues the mail without awaiting it, because `enqueueEmail` logs its own failures.
- Refund mails for returns that were born closed come from `payments`, not this file.
