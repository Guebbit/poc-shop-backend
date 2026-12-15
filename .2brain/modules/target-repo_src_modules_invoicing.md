---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/modules/invoicing/
files: 59
updated: 2026-12-14T16:57:35.116143+00:00
---

# src/modules/invoicing/

## Purpose

The `invoicing` module issues and serves the legal sales documents for orders: tax invoices and credit notes. It freezes them from facts that `orders` and `payments` have already recorded, numbers them in gap-free yearly series, and renders them as PDFs on demand. It also handles buyer-data retention, the buyer's-address encryption, correction of an invoice after a billing change, and the money figures used by stats. No route creates a document. Issuing happens only in event listeners.

## Key parts

- **Wiring and public surface**
  - `module.ts` registers the module with the kernel. It wires the listeners that issue documents: `ORDER_STATUS_CHANGED` to `paid` issues an invoice, `PAYMENT_REFUNDED` issues a credit note, and `order.billing_corrected` triggers a correction.
  - `index.ts` is the only surface siblings may import. It keeps the repository and the models' runtime code private, so nothing outside the module can write a document.
- **Issuing services (`services/`)**
  - `issue-invoice.ts` and `issue-credit-note.ts` freeze and number the documents. `issue-invoice.ts` is idempotent.
  - `correct-invoice.ts` cancels a live invoice and reissues it to the corrected buyer. `figures.ts` supplies the amounts it shares with credit notes.
  - `numbering.ts` allocates gap-free `{year}-{sequence}` numbers inside the insert transaction.
  - `credit-breakdown.ts` computes the VAT for partial credit notes.
- **Read and render services**
  - `for-caller.ts` provides caller-scoped reads, so a stranger gets the order's own 404.
  - `render.ts` turns a frozen document into PDF bytes. It is the only place that reaches the provider.
  - `stats.ts` computes invoiced and credited money per currency and time bucket.
  - `personal-data.ts` supplies the `POST /account/export` section.
- **Retention and PII**
  - `retention.ts` and `jobs.ts` run the scheduled sweeps. One reaps stored PDFs past their window. The other blanks buyer blocks whose tax retention has ended.
  - `pii.ts` encrypts the buyer address.
  - `services/reencrypt.ts` moves stored addresses onto the newest key.
- **Domain (`domain/`)**
  - Pure rules with no Express, Mongoose or tier imports. They cover credit-line shares, invoice remainder after earlier credits, the retention date, and the mapping of frozen lines to tax items.
- **Persistence**
  - `model.ts` holds the frozen invoice and credit-note schemas plus their numbering counters.
  - `repository.ts` is a hand-written write-once, read-by-`orderId` layer.
- **HTTP layer**
  - `routes.ts` mounts three downloads under `/orders`: the invoice, the credit-note list, and a single credit note.
  - `controllers/` holds the handlers and the shared `send-pdf.ts`.
  - `rate-limits.ts` applies one budget to both PDF downloads, because each can launch Chromium.
  - `presenter.ts` is the one place where frozen documents become JSON, for the account export and the credit-note list.
  - `openapi.yaml` is the module's API contract fragment.
- **PDF providers (`providers/`)**
  - `index.ts` defines the e-invoicing port and the registry, selected by `NODE_EINVOICING_PROVIDER`.
  - `pdf.ts` is the only shipped implementation. It uses an EJS template and headless Chromium.
  - `document-store.ts` is the on-disk PDF cache. It is a regenerable copy, not the record.
- **Other**
  - `config.ts` holds issuance and storage settings.
  - `audit.ts` declares the module's audit actions.
  - `emails.ts` resolves document copy into finished strings.
  - `templates/documents/` holds the template assets.
  - `tests/` includes contract tests for the routes.

## How it connects

- **`orders`**: invoicing reacts to order status changes and billing corrections. It shares the `/orders` route prefix with the orders router. It uses `orders`' tax extraction in `credit-breakdown.ts`, follows its email and PII codec conventions, and reuses the same Chromium PDF pipeline as the order receipt. The `orders` model documents the retention exemption that `personal-data.ts` cites.
- **`payments`**: refunds trigger credit notes through the `PAYMENT_REFUNDED` listener. The e-invoicing provider registry is modeled on `payments/providers`.
- **`account`**: invoicing supplies a section of the personal-data export, and its audit actions follow the pattern explained in `src/modules/account/audit.ts`.
- **`src/infrastructure/`**: invoicing registers its audit actions with the infrastructure audit system. Its re-encryption builds on `@infrastructure/security/reencrypt`.
- **`site`**: the seller's identity is configured there, and invoicing requires it at boot. `site` is not in the dependency list above.

I found no evidence in the provided files of direct relationships with `cart`, `delivery`, `inventory`, `products`, `returns`, `tasks` or `users`.

## Where to start

- `module.ts`: it shows what triggers issuing and how the module is wired into the kernel.
- `services/issue-invoice.ts`: it is the clearest example of freezing, numbering and idempotency. Read it before `issue-credit-note.ts` and `correct-invoice.ts`.

## Connected modules
```mermaid
flowchart LR
    m_src_modules_invoicing["src/modules/invoicing/"]
    m_scenarios["scenarios/<br/>57 files"]
    m_scripts["scripts/<br/>123 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>167 files"]
    m_src_modules["src/modules/<br/>267 files"]
    m_src_modules_account["src/modules/account/<br/>221 files"]
    m_src_modules_cart["src/modules/cart/<br/>82 files"]
    m_src_modules_delivery["src/modules/delivery/<br/>102 files"]
    m_src_modules_inventory["src/modules/inventory/<br/>70 files"]
    m_src_modules_orders["src/modules/orders/<br/>159 files"]
    m_src_modules_payments["src/modules/payments/<br/>125 files"]
    m_src_modules_products["src/modules/products/<br/>80 files"]
    m_src_modules_returns["src/modules/returns/<br/>94 files"]
    m_src_modules_tasks["src/modules/tasks/<br/>69 files"]
    m_src_modules_users["src/modules/users/<br/>96 files"]
    m_src_modules_invoicing --- m_scenarios
    m_src_modules_invoicing --- m_scripts
    m_src_modules_invoicing --- m_src
    m_src_modules_invoicing --- m_src_infrastructure
    m_src_modules_invoicing --- m_src_modules
    m_src_modules_invoicing --- m_src_modules_account
    m_src_modules_invoicing --- m_src_modules_cart
    m_src_modules_invoicing --- m_src_modules_delivery
    m_src_modules_invoicing --- m_src_modules_inventory
    m_src_modules_invoicing --- m_src_modules_orders
    m_src_modules_invoicing --- m_src_modules_payments
    m_src_modules_invoicing --- m_src_modules_products
    m_src_modules_invoicing --- m_src_modules_returns
    m_src_modules_invoicing --- m_src_modules_tasks
    m_src_modules_invoicing --- m_src_modules_users
    style m_src_modules_invoicing stroke-width:3px
```

[[target-repo_ROOT|/ (repository root)]] · [[target-repo_scenarios|scenarios/]] · [[target-repo_scripts|scripts/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules|src/modules/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_cart|src/modules/cart/]] · [[target-repo_src_modules_delivery|src/modules/delivery/]] · [[target-repo_src_modules_inventory|src/modules/inventory/]] · [[target-repo_src_modules_orders|src/modules/orders/]] · [[target-repo_src_modules_payments|src/modules/payments/]] · [[target-repo_src_modules_products|src/modules/products/]] · [[target-repo_src_modules_returns|src/modules/returns/]] · [[target-repo_src_modules_tasks|src/modules/tasks/]] · … and 1 more

## Files
- `src/modules/invoicing/audit.ts` — Declares the audit action strings the invoicing module emits. It registers them with the infrastructure audit system by TypeScript module augmentation, not a shared enum. The file's header points to `src/modules/account/audit.ts` for the reasoning. The `admin.` prefix marks actions that only staff produce.
- `src/modules/invoicing/config.ts` — Declares the invoicing module's configuration. It defines how an invoice document is issued (provider, PDF and buyer-data retention) and where rendered PDFs are stored. The seller's own identity (legal name, VAT number, address) is not configured here. It lives in the `site` module, and this module requires it at boot.
- `src/modules/invoicing/controllers/get-order-credit-note.ts` — Express controller that serves the PDF of a credit note for an order (`GET /orders/:id/credit-notes/:creditNoteId`). It is the credit-note twin of `getOrderInvoice`. It returns `200` with the PDF when the order has that credit note, `404` when the credit note was never issued, belongs to another order, or the order doesn't exist, and `500` on a render failure.
- `src/modules/invoicing/controllers/get-order-credit-notes.ts` — Express controller for `GET /orders/:id/credit-notes`. It returns the list a client picks a credit-note download from: one row per refund that settled on the order. The result is `[]` for an order that was never refunded or whose money the caller may not read, and `404` for an order the caller cannot see.
- `src/modules/invoicing/controllers/get-order-invoice.ts` — Express controller for `GET /orders/:id/invoice`. It returns an order's invoice as a PDF. It renders the PDF on the request thread when none is stored, then streams the bytes back. Non-admin callers can only see their own order's invoice.
- `src/modules/invoicing/controllers/send-pdf.ts` — Provides the single shared helper that writes a PDF response for the two private document downloads: the invoice and the credit note. It centralizes the status and headers so both endpoints answer identically.
- `src/modules/invoicing/domain/credit-shares.ts` — Pure arithmetic for the lines of a credit note that reverses only part of an invoice. It spreads a refunded gross amount across the VAT rates the invoice charged, producing one line per rate. It has no database, model or tax-function dependency, so it can be tested in isolation. VAT is extracted from the resulting lines later by `src/modules/invoicing/services/credit-breakdown.ts`.
- `src/modules/invoicing/domain/index.ts` — Barrel file for the invoicing module's domain layer. It re-exports the layer's pure business rules from one entry point. Its module doc says the layer holds pure rules only and is lint-guaranteed free of Express, Mongoose and every tier.
- `src/modules/invoicing/domain/remainder.ts` — Pure arithmetic that computes what an invoice still stands for after earlier credit notes have taken part of it. It is used when correcting an invoice: the original is cancelled and the remainder reissued, so the same money is never credited twice. It needs no database, so it is easy to unit test.
- `src/modules/invoicing/domain/retention.ts` — Pure rule for when an invoice's buyer block stops needing to be kept. Tax record periods run to the end of the issue year plus N years, so a document is due on 1 January of (issue year + N + 1) in the zone it was issued in. This avoids the naive `issuedAt + N * 365 days`, which could fire up to a year early. The cited legal basis is IT art. 2220 c.c., DE and FR.
- `src/modules/invoicing/domain/tax-items.ts` — Provides a single mapping from an issued document's frozen lines to the "priced, taxed item" shape the tax functions expect. Using one spelling of this conversion means the invoice email, a credit note's totals, and its VAT breakdown all read a line the same way.
- `src/modules/invoicing/emails.ts` — Resolves all the copy for the invoicing module's documents (invoice and credit-note PDFs) into finished strings. The language is passed in as an argument and the output is ready text, so the EJS template behind it only interpolates. It is named `emails.ts` to follow `@modules/orders/emails`, although nothing here is mailed. The PDF is downloaded.
- `src/modules/invoicing/index.ts` — Public barrel for the invoicing module. It is the only surface sibling modules may import. It re-exports the module's services, domain, emails and model types, and deliberately keeps the repository and the models' runtime code private. As a result, nothing outside the module can write an invoice or a credit note.
- `src/modules/invoicing/jobs.ts` — Declares the scheduled jobs owned by the `invoicing` module: one that reaps stored invoice PDFs past their retention window, and one that erases invoice buyer blocks that are due for erasure. The kernel's job registry picks up the exported list.
- `src/modules/invoicing/model.ts` — Defines the Mongoose schemas and TypeScript types for issued invoices and credit notes, plus (per the module header) their own yearly numbering counters in the `{ _id: year, seq }` convention, one counter per series. Both documents are frozen at issue: every field is copied from the order (or invoice, for a credit note) when written and never re-read or re-joined. They are never exposed as JSON, only as a rendered PDF, so there is no serialization transform.
- `src/modules/invoicing/module.ts` — Manifest entry for the `invoicing` module. It registers the module with the kernel and wires up the event listeners that freeze tax invoices and credit notes. Invoicing owns the `Invoice`/`CreditNote` collections and their numbering series. No route creates either document. Both are issued only from the listeners here, in reaction to facts that `orders` and `payments` already recorded.
- `src/modules/invoicing/openapi.yaml` — This is the OpenAPI 3.1 contract fragment for the `invoicing` module (version `0.1.0`). It defines the endpoints for downloading frozen invoice and credit-note PDFs and for listing an order's credit notes. It also defines the module's section of the account data export. Shared parameters, responses and schemas are referenced from a shared root contract file (`openapi.root.yaml` under `shared/contracts`).
- `src/modules/invoicing/pii.ts` — Encrypts and decrypts the buyer's address (the "party") frozen on an invoice or credit note, so the stored copy is protected (GDPR Art. 32) while the document itself remains a whole legal copy. It is the invoicing twin of the orders module's codec and uses the same `NODE_PII_ENCRYPTION_KEY` ring.
- `src/modules/invoicing/presenter.ts` — Converts frozen invoice and credit-note documents into JSON-ready shapes. It is the one place in the invoicing module where frozen documents become JSON: the `POST /account/export` section and the per-order credit-note list. Other reads in the module return rendered PDFs, not the frozen document.
- `src/modules/invoicing/providers/document-store.ts` — On-disk cache of finished PDFs (invoices, credit notes) so a repeat download streams a stored file instead of re-rendering with Chromium. It is not a record: the frozen invoice data in Mongo is the legal record, and a stored PDF is a regenerable, never-backed-up copy that disappears after its retention window. A PDF re-rendered after its file was reaped uses the current template, so its look can change but its numbers do not.
- `src/modules/invoicing/providers/index.ts` — Defines the e-invoicing port: the interface a national e-invoicing network plugs into, plus the registry that picks the active implementation. The choice is a deployment setting (`NODE_EINVOICING_PROVIDER`), not a code path. It is modeled on `payments/providers`. Only one implementation ships, `pdf`. Italy's SdI and the EU's Peppol are explicitly not built. The port renders only the buyer's copy. Transmitting to an authority is a separate step at issue time, in `src/modules/invoicing/services/issue-invoice.ts` and `issue-credit-note.ts`.
- `src/modules/invoicing/providers/pdf.ts` — The default (and only shipped) e-invoicing provider. It renders an invoice or credit note to a PDF using an EJS template and headless Chromium, through the same pipeline `orders` uses for its receipt (`renderHtmlToPdf` from `@modules/browser`). It implements the `EInvoicingProvider` port defined in the providers index.
- `src/modules/invoicing/rate-limits.ts` — Defines the invoicing module's rate-limit budget and the Express middleware built from it. A single budget covers both `GET /orders/:id/invoice` and `GET /orders/:id/credit-notes/:creditNoteId`, because both spawn the same Chromium launch (`renderHtmlToPdf`), which costs CPU and memory beyond a normal request handler.
- `src/modules/invoicing/repository.ts` — Hand-written persistence layer for invoices, credit notes and their two yearly numbering counters. It exists instead of the generic `create-repository` factory because neither document is ever searched, paginated, updated or deleted. Each is written once and read back by `orderId`.
- `src/modules/invoicing/routes.ts` — Defines the Express router for invoicing's three download routes: the order invoice, the list of credit notes, and a single credit note. The router is mounted at `/orders` and shares that prefix with the `orders` module's own router (see `./module.ts`).
- `src/modules/invoicing/services/correct-invoice.ts` — Cancels an order's live invoice and reissues it to the corrected buyer after staff change the billing address. It issues a credit note and a replacement invoice with identical figures, so no money moves and the books net to zero. It is the work done by the `order.billing_corrected` listener in `module.ts`.
- `src/modules/invoicing/services/credit-breakdown.ts` — Computes the VAT figures for a partial credit note. It is the single place where the split credit lines meet the tax function from the `orders` module. It lives in `services/` rather than `src/modules/invoicing/domain/credit-shares.ts` because the tax extraction is `orders`' rule, and a domain folder may not import from a sibling module.
- `src/modules/invoicing/services/figures.ts` — Derives the money a document stands for from an invoice: what a full credit note mirrors, and what a correction cancels and reissues. It is shared by `issue-credit-note.ts` and `correct-invoice`, so a cancelled invoice and its replacement agree to the cent. The file header points to `docs/modules/invoicing.md#correcting-the-buyer`.
- `src/modules/invoicing/services/for-caller.ts` — Provides the three reads behind the invoice and credit-note routes, each answering a *caller* rather than a bare id. The order is first read through the caller's own scope, so a stranger gets the order's own 404. The rule for who may see credit notes lives here, next to the lookup it guards. The controller keeps only request-bound work: the staff-read audit and the PDF bytes.
- `src/modules/invoicing/services/index.ts` — Barrel file for the invoicing module's service layer. It gathers every invoicing operation into a single `invoicingService` object so controllers, event listeners, sibling modules and tests all reach the module through one entry point.
- `src/modules/invoicing/services/issue-credit-note.ts` — Freezes and numbers a credit note for a refund. It is the work behind this module's `PAYMENT_REFUNDED` listener in `module.ts`. One credit note is issued per refund. A full refund mirrors the original invoice's lines and totals. A partial refund carries only the refunded share, so an order refunded in parts gets one note per part.
- `src/modules/invoicing/services/issue-invoice.ts` — Freezes a paid order into its invoice. It is the one write the invoicing module makes in response to `ORDER_STATUS_CHANGED` (`to: 'paid'`), and `module.ts`'s listener delegates to it. It is idempotent. If an event is redelivered, or two settlements race on the same order, only one invoice is created. The loser's duplicate-key error aborts its transaction, so its number is released, and it then reads the winner's row.
- `src/modules/invoicing/services/numbering.ts` — Turns each invoicing series' atomic yearly counter into its printed number, formatted `{year}-{sequence}` (the same format as order numbers, via `formatYearlySequence`). Unlike order numbers, these series must be gap-free (VAT Directive Art. 226(2); a credit note counts as an invoice under Art. 219). Allocation therefore happens inside the transaction that inserts the document, so a lost race aborts and gives the number back.
- `src/modules/invoicing/services/personal-data.ts` — Provides the invoicing module's section of the `POST /account/export` personal-data export (wired in via `personalData` in `module.ts`). It gathers every invoice and credit note issued for an account's orders. It has no `erase` counterpart, because neither collection stores `userId`. Both are keyed only by `orderId`. Once `orders`' `detachUserId` has broken the link on the order itself, there is nothing left to unlink here. The file cites the Art. 17(3)(b)/(e) retention exemption, as documented in `src/modules/orders/model.ts`.
- `src/modules/invoicing/services/reencrypt.ts` — Moves the buyer address (`billingAddress`) frozen on every invoice and credit note onto the newest `NODE_PII_ENCRYPTION_KEY`. It is the invoicing-side implementation behind the ops script `reencrypt`; the generic re-encryption machinery lives in `@infrastructure/security/reencrypt`.
- `src/modules/invoicing/services/render.ts` — Turns a frozen invoice or credit note into PDF bytes. It is the only place either document reaches `resolveEInvoicingProvider`, so controllers never touch the provider port. PDFs are rendered lazily on the first download, not at issue. They are then kept on disk for `NODE_INVOICE_PDF_RETENTION_DAYS` and served from there. The frozen Mongo data is the record, and the stored file is a regenerable copy.
- `src/modules/invoicing/services/retention.ts` — Implements the `reap:invoices` sweep. It blanks the buyer block of invoices and credit notes whose tax retention period has ended. The numbered document stays, with its seller, lines and amounts, because stats read revenue from it and a credit note points at its invoice. Only the buyer's personal data is removed.
- `src/modules/invoicing/services/stats.ts` — Computes the money figures for the stats: what was invoiced and what was credited, summed per currency and time bucket. Invoices and credit notes are the frozen, dated (`issuedAt`) rows, so all money figures come from them rather than from orders (no stored total) or payments/refunds (one gross amount, no VAT or shipping split). A document counts on the day it was issued, in the shop's zone.
- `src/modules/invoicing/templates/documents/logo.svg` — A static SVG logo asset for the invoicing module's document templates. It is a wordmark with a round icon on the left, rendered in two teal/cyan tones. Document templates can use it as the brand image on generated invoices.
- `src/modules/invoicing/tests/contract/api.contract.test.ts` — Contract tests for the invoicing routes under `/orders/{id}`: the invoice PDF, the credit-note list and a single credit note's PDF. Each declared response branch is made reachable over HTTP and checked against the API spec. Ownership scope, the busy queue (503) and the number series are deliberately left to `tests/integration/`.
- `src/modules/invoicing/tests/factories.ts` — Test helpers for the invoicing module. Invoices are frozen by a fire-and-forget `ORDER_STATUS_CHANGED` listener, so tests can't read them synchronously. This file gives tests a way to wait for the invoice and re-exports the credit-note issuer so sibling modules can freeze credit notes directly.
- `src/modules/invoicing/tests/integration/correct-invoice.test.ts` — End-to-end integration test for staff correcting the buyer on an invoiced order. `orders` writes the new billing address and announces it. `invoicing` then cancels the live invoice with a credit note and issues a replacement. Tests go through `orderService.correctBillingAddress` and the real `module.ts` subscription, so the event wiring is covered too. The one exception is the redelivery test, which calls the listener's function directly, twice, with one event id.
- `src/modules/invoicing/tests/integration/credit-note-catch-up.test.ts` — Integration test, run against real Mongo, for what happens when a "dead" invoice event is revived. After the invoice step is lost, replaying the paid event must issue the invoice and then one credit note per settled refund, oldest first and never twice. A refund that has not settled gets no note. The flow goes through `payments`' public service and the real `module.ts` subscription to the order-paid event.
- `src/modules/invoicing/tests/integration/download.test.ts` — Integration test suite for `GET /orders/{id}/invoice` (and, per the module doc, `/credit-notes`) exercised over real HTTP. It covers the 404 for an order that hasn't been invoiced, the 200 PDF once it has, ownership scoping consistent with other order reads, admin access and audit logging, render-queue overload, stored-PDF caching, and the `actions.invoice` flag on `GET /orders/{id}`.
- `src/modules/invoicing/tests/integration/issue-credit-note.test.ts` — End-to-end integration test for credit-note issuance in the invoicing module. A credit note is only ever frozen when a refund settles on a `succeeded` payment, so the tests drive the real `payments` flow (`refundForOrder` / `refundOrderPayment`) and the real `PAYMENT_REFUNDED` subscription in `src/modules/invoicing/module.ts`. `issueCreditNote` is called directly only for edge cases (idempotency, races, year numbering, seller snapshot, failure rollback).
- `src/modules/invoicing/tests/integration/issue-invoice.test.ts` — Integration tests for invoice issuance, end to end. An order's `pending → paid` transition is the only thing that freezes an invoice. Most tests reach it through `orders`' own `markPaid` and the real `src/modules/invoicing/module.ts` subscription. They never call `issueInvoice` directly, so the event wiring is tested too. The tests that do call `invoicingService.issueInvoice` directly are the race, idempotency and failure cases.
- `src/modules/invoicing/tests/integration/reencrypt.test.ts` — Integration test for the invoicing module's `reencrypt` operation. It checks that the buyer billing address frozen on an invoice is rewritten from the old PII key to the newest key in a rotated key ring. It also checks that the data still decrypts under the invoice's own id, and that a second run changes nothing.
- `src/modules/invoicing/tests/integration/retention.test.ts` — End-to-end integration test for the `reap:invoices` retention job. It checks that invoices and credit notes lose their buyer block (`billingAddress`) at the end of their tax retention period. Everything else on the document stays, the cached PDF is deleted, and a second run is a no-op. The test drives this through `eraseDueBuyers(now)` on the invoicing service.
- `src/modules/invoicing/tests/unit/config.test.ts` — Unit test for the invoicing module's boot-time configuration check. It verifies that the app refuses to start unless the operator's legal identity is set. This identity is optional in `site`, and every invoice prints it as the seller. The check only reads environment variables, so a unit test is enough.
- `src/modules/invoicing/tests/unit/credit-breakdown.test.ts` — Unit tests for `creditBreakdownOf` (from `services/credit-breakdown`) fed by `creditShares` (from the invoicing `domain`). They check that the figures of a partial credit note add up: VAT is extracted once per rate, and the gross reconciles to the refunded amount to the cent.
- `src/modules/invoicing/tests/unit/credit-shares.test.ts` — Unit tests for `creditShares`, the domain function that spreads a refunded amount across an invoice's VAT rates and returns credit-note lines. It uses pure in-memory data, with no database and no tax function, so it pins the arithmetic only. The module doc says other test files cover that the figures add up and the real refund flow.
- `src/modules/invoicing/tests/unit/document-store.test.ts` — Unit tests for the invoicing document store, a private directory of finished PDFs. They check behavior through what lands on disk: only one filename shape ever reaches a path, writes are atomic, and the reaper deletes by age alone.
- `src/modules/invoicing/tests/unit/emails.test.ts` — Unit tests for the invoice/credit-note document view builder in `@modules/invoicing/emails`. The view renders money and one line per item, so the tests guard against formatting slips that would read as billing errors. The suite is adapted from the retired `invoiceDocument` suite in `src/modules/orders/tests/unit/emails.test.ts`.
- `src/modules/invoicing/tests/unit/pdf-provider.test.ts` — Unit tests for the shipped PDF e-invoicing provider's real EJS template. The headless browser is mocked, so the HTML handed to it can be captured and inspected. This checks that the template actually prints the strings and fields the view-model produces (a separate `emails.test.ts` only proves those strings exist).
- `src/modules/invoicing/tests/unit/remainder.test.ts` — Unit tests for `remainderLines`, which computes what an invoice still stands for after credit notes have been applied against it. The function takes plain data and returns lines, so the tests need no database or fixtures. The file header points to `src/modules/invoicing/tests/integration/correct-invoice.test.ts` for coverage through a real correction.
- `src/modules/invoicing/tests/unit/render.test.ts` — Unit tests for `renderInvoicePdf` and `renderCreditNotePdf`, covering the stored-copy layer in front of the PDF renderer. The e-invoicing provider is mocked (no Chromium), while the document store is real, writing to a temp directory. The tests check these behaviours: the second download is served from the stored file, a retention of `0` stores nothing, and a failing store never fails the download.
- `src/modules/invoicing/tests/unit/retention.test.ts` — Unit tests for the buyer-document retention ("tax clock") rule. They pin down that a document becomes due on 1 January of (issue year + N + 1) in the zone it was issued in, and that the scan bound used to find candidates never excludes a document that is actually due.
- `src/modules/invoicing/tests/unit/routes.test.ts` — Unit tests for the invoicing route table. They check which routes the invoicing router mounts, which guards protect them, and which rate-limit namespace each route uses. The router is mounted at `/orders` and shares that path with the `orders` module's own router (see `src/modules/site/module.ts` and `src/modules/orders/tests/unit/routes.test.ts`).
- `src/modules/invoicing/tests/unit/schema-contract.test.ts` — A unit test that pins the schema contract of the frozen tax documents. Both the invoice and the credit note copy the order's own `orderNumber` and `currency`, and neither has a fallback if one is missing, so both fields must be required on each schema.

---
[[target-repo_INDEX|← target-repo index]]
