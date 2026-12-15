---
source: src/infrastructure/persistence/yearly-counter.ts
source_sha256: 27f0109018851e25db6300b630bfcef0d4872b53b4fbed5c3b4dfe57495c9f62
context_sha256: f6cb037c32cd95e4a5911c4affbecd38c65b8fdbac0802176812a5564307ae63
generated_at: 2026-12-15T06:06:13.439075+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/yearly-counter.ts

## Purpose
Provides the shared mechanism behind `{year}-{sequence}` document numbers. Each year has one counter document, bumped by a single atomic upsert. Order numbers and invoice numbers both use it. The two series make different promises (gaps are fine for orders, illegal for invoices), so each module owns its own counter model and decides what `session` means for it.

## Key elements
- `YearlyCounterDocument`: Mongoose document interface. `_id` is the calendar year (a number) and `seq` is the last number handed out.
- `incrementYearlyCounter(counterModel, year, session?)`: runs `findOneAndUpdate` on `{ _id: year }` with `$inc: { seq: 1 }`, `upsert: true` and `returnDocument: 'after'`. It creates the year's row on first use and resolves to the number just taken (1 for the first document of the year). An optional `ClientSession` ties the increment to a transaction, so an abort gives the number back.
- `formatYearlySequence(year, sequence)`: returns `{year}-{sequence}` with the sequence zero-padded to 6 digits, e.g. `2026-000041`.

## Relationships
The file's own docs say order numbers and invoice numbers both use it. The graph neighbors are the likely consumers:
- `src/modules/invoicing/services/numbering.ts` and `src/modules/invoicing/repository.ts` (invoicing side)
- `src/modules/orders/services/order-numbering.ts` (orders side)
- `tests/unit/infrastructure/persistence/yearly-counter.test.ts` covers this file.

The file imports only Mongoose types. The counter model is passed in by the caller and is not defined here.

## Notes
- The file has no model of its own. Each series must supply its own counter collection, which keeps order and invoice sequences independent.
- Gap-free numbering depends on the caller passing a `session` and on that transaction's behavior. Without a session, a number that has been taken is not given back if the caller later fails.
- Padding is a minimum width. Sequences above 999999 produce longer strings and are not truncated.
