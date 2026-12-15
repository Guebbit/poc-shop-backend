---
source: src/modules/invoicing/module.ts
source_sha256: 09a8b8adf100b0dd3a15ab3136ed3759ee9b79343a50645b5b5736d009e9ebc2
context_sha256: 046c0e8f3a9fa689df273cf8f9efaae1a5901940ec19a18bac9b6fbb80bd9e2c
generated_at: 2026-12-14T12:46:38.364409+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/module.ts

## Purpose
Manifest entry for the `invoicing` module. It registers the module with the kernel and wires up the event listeners that freeze tax invoices and credit notes. Invoicing owns the `Invoice`/`CreditNote` collections and their numbering series. No route creates either document. Both are issued only from the listeners here, in reaction to facts that `orders` and `payments` already recorded.

## Key elements
- **Default export** (`satisfies AppModule`): the module manifest. Fields:
  - `name: 'invoicing'`.
  - `mounts`: the `router` from `./routes`, mounted at `/orders`.
  - `jobs`, `rateLimits`, and `config`. `config` combines `invoicingConfig.slice`, `documentStoreConfig.slice` and `invoicingProviderProbe.slice`.
  - `reencrypt`: `invoicingService.reencryptInvoices`. The buyer address frozen on each document is PII-encrypted.
  - `staffReadPurposes`: maps the admin invoice-viewed and credit-note-viewed audit actions to purpose strings.
  - `personalData`: one `invoicing` section whose `collect` calls `collectPersonalData(subject.userId)`. It has no `erase` hook.
  - `locales` and `templates`: paths resolved from `__dirname`.
  - `subscribe`: registers three domain-event listeners (below).
- **Listeners** inside `subscribe`:
  - `ORDER_STATUS_CHANGED` → when `to === OrderStatus.paid`, re-reads the order with `orderService.getById`, then calls `invoicingService.issueInvoice`. If an invoice results, it calls `creditSettledRefunds(orderId)`.
  - `ORDER_BILLING_CORRECTED` → `correctInvoice(orderId, eventId)`.
  - `PAYMENT_REFUNDED` → `issueCreditNote({ orderId, refundId, amount, full, goods? })`.

## Relationships
- `@kernel/registry`: supplies the `AppModule` type that the manifest must satisfy.
- `@kernel/events`: supplies `onDomainEvent`, used for all three subscriptions.
- `@modules/orders` and `@modules/payments`: supply the events listened to (`ORDER_STATUS_CHANGED`, `ORDER_BILLING_CORRECTED`, `PAYMENT_REFUNDED`) and `orderService`. `OrderStatus` comes from `@types`.
- `./routes`: the router, mounted at `/orders`, which is a prefix shared with the `orders` module.
- `./services` (`invoicingService`), `./services/correct-invoice`, `./services/issue-credit-note` and `./services/personal-data`: the business logic the listeners and manifest delegate to.
- `./config`, `./providers`, `./jobs`, `./rate-limits` and `./audit`: supply the config slices, the provider probe, the jobs, the rate limits and the audit action constants.
- `templates/` (which holds the document assets, including `logo.svg`) and `locales/`: directories the manifest points to.
- The integration tests `correct-invoice.test.ts` and `credit-note-catch-up.test.ts` exercise the correction and refund catch-up flows.

## Notes
- A listener failure is logged by `emitDomainEvent`. It never rolls back the triggering write, so an order stays `paid` even if its invoice freeze failed. The file's stated stance is that a missing invoice is possible but a skipped invoice number is not.
- The paid-status listener does a fresh `getById` because the event payload carries only `{ orderId, from, to }`.
- After an invoice is issued, `creditSettledRefunds` issues credit notes for refunds that settled while the invoice event was dead.
- Delivery is at-least-once. `meta.eventId` is used as the credit note's `correctionKey`, so a redelivery issues nothing.
- Documents are never deleted or re-rendered from live config. The only writes after issue are `reap:invoices`, which blanks the buyer block, and a buyer correction, which marks the old invoice `corrected` next to its replacement.
- Design docs: `docs/modules/invoicing.md` and `scripts/contracts/fragments.ts`.
