---
source: src/infrastructure/persistence/yearly-counter.ts
source_sha256: 27f0109018851e25db6300b630bfcef0d4872b53b4fbed5c3b4dfe57495c9f62
context_sha256: ad4c4b380d14bdf83450be5358dff4c57ffec849af2bf08e0b3abee3b2a0fd70
generated_at: 2026-12-19T11:04:56.427081+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/yearly-counter.ts

## Purpose
Provides the shared yearly counter behind `{year}-{sequence}` document numbers. Each year has one counter document, incremented by a single atomic upsert. Order numbers and invoice numbers both use it. The two series differ in their promises: gaps are fine for orders and illegal for invoices. So each module owns its own counter model and decides what `session` means for it.

## Key elements
- `YearlyCounterDocument`: Mongoose document interface. `_id` is the calendar year (a number) and `seq` is the last number handed out.
- `incrementYearlyCounter(counterModel, year, session?)`: runs `findOneAndUpdate` on `{ _id: year }` with `$inc: { seq: 1 }`, `upsert: true` and `returnDocument: 'after'`. It returns the new `seq`, which is 1 for the year's first document. Passing a `ClientSession` ties the increment to that transaction, so an abort gives the number back.
- `formatYearlySequence(year, sequence)`: returns `{year}-{sequence}` with the sequence zero-padded to 6 digits (`SEQUENCE_WIDTH`), e.g. `2026-000041`.

## Relationships
The neighbor files below are listed as graph neighbors of this file. The file itself imports only `mongoose` types.
- `src/modules/orders/services/order-numbering.ts` and `src/modules/invoicing/services/numbering.ts`: the order and invoice numbering services, which use the helpers here.
- `src/modules/orders/repository.ts` and `src/modules/invoicing/repository.ts`: the module repositories. They are related through the graph, and their counter models are presumably what get passed in as `counterModel`.
- `tests/unit/infrastructure/persistence/yearly-counter.test.ts`: unit tests for this file.

## Notes
- The function takes the counter model as a parameter and has no counter collection of its own. Orders and invoices therefore keep separate sequences.
- Gap-free numbering depends on callers passing a `session` and keeping the increment in the same transaction as the document it numbers. Without a session, an increment is not rolled back.
- The sequence is padded to a minimum of 6 digits, but a larger number is not truncated.
