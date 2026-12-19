---
source: src/modules/invoicing/module.ts
generated_at: 2026-12-19T11:33:09.388413+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/module.ts

## Purpose
Manifest entry for the `invoicing` module. It registers the module with the kernel and wires up the event listeners that freeze tax invoices and credit notes. The module owns the `Invoice`/`CreditNote` collections and their numbering series. It shares the `/orders` URL prefix with `orders`. No route creates an invoice or credit note. Both are created only by the listeners in this file, in reaction to facts that `orders` or `payments` already recorded.

## Key elements
- **Default export** (`satisfies AppModule`): the module manifest. Its fields are:
  - `name: 'invoicing'`.
  - `mounts`: mounts `router` from `./routes` at `/orders`.
  - `jobs`: `invoicingJobs`.
  - `config`: the slices from `invoicingConfig`, `documentStoreConfig` and `invoicingProviderProbe`.
  - `rateLimits`: `invoicingRateLimits`.
  - `reencrypt`: `invoicingService.reencryptInvoices`, because the frozen buyer address is PII-encrypted.
  - `staffReadPurposes`: maps the `ADMIN_INVOICE_VIEWED` and `ADMIN_CREDIT_NOTE_VIEWED` audit actions to purpose strings.
  - `personalData`: one `invoicing` section whose `collect` calls `collectPersonalData(subject.userId)`. There is deliberately no `erase`; the file's comment points to the docblock of the invoicing module's own `./services/personal-data.ts` for the reason.
  - `locales` and `templates`: the `locales` and `templates` directories next to this file.
  - `subscribe`: registers the three domain-event listeners below.
- **`ORDER_STATUS_CHANGED` listener**:
  - It ignores any change whose `to` is not `OrderStatus.paid`.
  - It re-reads the order with `orderService.getById`, because the event carries only `{ orderId, from, to }`.
  - It calls `invoicingService.issueInvoice(order)`.
  - If an invoice came back, it calls `creditSettledRefunds(orderId)`. This issues credit notes for refunds that settled while the invoice event was dead.
- **`ORDER_BILLING_CORRECTED` listener**: calls `correctInvoice(orderId, eventId)`. It passes `meta.eventId` as the credit note's `correctionKey`, so a redelivered event issues nothing (at-least-once delivery).
- **`PAYMENT_REFUNDED` listener**: calls `issueCreditNote({ orderId, refundId, amount, full, goods? })`. `goods` is included only when present.

## Relationships
- `@kernel/registry`: provides the `AppModule` type that the manifest must satisfy.
- `@kernel/events`: provides `onDomainEvent`, used to subscribe.
- `@modules/orders` and `@modules/payments`: supply `orderService` and the events `ORDER_STATUS_CHANGED`, `ORDER_BILLING_CORRECTED` and `PAYMENT_REFUNDED`.
- `./routes`, `./jobs`, `./config`, `./rate-limits`, `./providers`, `./audit`: each supplies the matching manifest field.
- `./services/index` provides `invoicingService`. `./services/correct-invoice`, `./services/issue-credit-note` and `./services/personal-data` provide the handlers the listeners and `personalData` call.
- The neighbors `module.yaml` and the two integration tests (`correct-invoice.test.ts`, `credit-note-catch-up.test.ts`) are not imported here. The tests appear to cover the correction and refund catch-up paths.

## Notes
- A listener failure is logged by `emitDomainEvent` and never rolls back the triggering write. An order that reached `paid` stays `paid` even if its invoice freeze failed. The file's comments say a missing invoice is possible, but a skipped invoice number is not.
- Invoices and credit notes are never deleted or re-rendered from live config, and the module has no delete door. The only later writes are `reap:invoices`, which blanks the buyer block, and a buyer correction, which flips the old invoice to `corrected` beside its replacement.
- The `/orders` prefix is shared with `orders`, as `account`/`addresses` already do. See `./routes.ts`.
- PDFs are printed with `browser`'s Chromium (`renderHtmlToPdf`), and this module keeps its own stored PDFs.
- Design docs: `docs/modules/invoicing.md#its-neighbourhood`. The file's `@see` tag for which fragment owns which operation points to `scripts/contracts/fragments.ts`.
