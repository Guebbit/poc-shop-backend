---
source: src/modules/shop-tasks/tests/unit/openings.test.ts
source_sha256: e2fdb192a8a7c8f048082cbec1be09643f9b4713ee60329c0a2198935a83323b
context_sha256: 7e64a3418747b1bcb4656224d010a12f2e532506a69adca46e8f5b916b5d1d15
generated_at: 2026-12-14T14:13:38.725771+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/shop-tasks/tests/unit/openings.test.ts

## Purpose
Pure unit tests (no mocks, no database) for the opening builders in `src/modules/shop-tasks/domain/openings.ts`. Each builder turns a shop situation (delay, payment mismatch, refund, dispute, etc.) into a `SystemOpening`, which is a to-do with a kind, link, route set, message and due date. The consent reminder (16 CFR 435.2) gets the most thorough coverage because its reach depends on the shop's country.

## Key elements
- **Fixtures**: `NOW` (judgement instant), `DAY_MS`, `AGREED` / `AGREED_PLUS_30` (agreed delivery date and the 30-day grace), `MISMATCH` (amount and currency differ), `UNRECORDED` (refund the import could not record), and a `delay(overrides)` factory for delay notices.
- **`consentDueOpening` suite**:
  - Opens, due agreed + 30 days, when no new date is given. Also opens when the new date is past that grace.
  - Does not open for a new date inside the grace.
  - Measures later slips against `promisedAt`, the date the buyer now holds.
  - Never opens when `promisedAt` is undefined (the buyer was told there is no date yet).
  - Jurisdiction cases use `it.each` over the six FTC Rule jurisdictions (`US`, `PR`, `GU`, `VI`, `AS`, `MP`). They are written out literally, not read from the constant under test. It opens if either the shop's country or the ship-to country is one of them. It never opens when neither is.
- **"the other openings" suite**: builds a table `all` covering refund owed, amount mismatch, refund unrecorded, return refund short, paid without hold, refund refused and dispute. It checks that each has:
  - a valid `TaskKind`;
  - a route set declared in `PERMISSION_SETS`;
  - an `openKeyOf` key of the form `kind:linkType:linkId`.
  - It also checks that none sets `subjectId` and that no message contains `@`.
  - Message wording is asserted for amount mismatch (routed to `AuditDisplay`; shows expected against received; prints "not reported" rather than "undefined") and for refund unrecorded (lost race vs. other currency).
  - Dispute `dueAt` is the provider's `evidenceDueBy`, else `NOW`.
- **`disputeAwaitingBankOpening`**: link is the dispute, route set `PaymentRefunding`, due 75 days out, `noDueSoon: true`.
- **Refund openings**: `refundRefusedOpening` and `refundReversedOpening` messages never offer to "cancel". The reversal has subject "Refund sent back by the bank", is due `NOW`, and routes to `PaymentRefunding`.
- **Legal deadline suite**: an optional third argument `{ rule, day }` adds a line to the message. For a withdrawal it reads "Legal refund deadline (withdrawal): <day>.". For a faulty item it reads "(faulty item): refund now." with no date. Without the argument, no line is added.
- **Dispute identity suite**: both dispute to-dos are keyed by the dispute id, so two disputes on one payment get distinct open keys. The visible content ends mid-test.

## Relationships
- Tests `../../domain/openings` (`consentDueOpening`, `amountMismatchOpening`, `disputeOpening`, `disputeAwaitingBankOpening`, `paidWithoutHoldOpening`, `refundOwedOpening`, `refundRefusedOpening`, `refundReversedOpening`, `refundUnrecordedOpening`, `returnRefundShortOpening`, `accountReviewOpening`, `refundOwedAfterDisputeOpening`). The last two are imported, and no test using them is visible in the shown content.
- `@kernel/permissions` supplies `PERMISSION_SETS`, used to check that each `routeSet` is a declared set.
- `@modules/tasks` (`src/modules/tasks/index.ts`) supplies `openKeyOf` and the `SystemOpening` type. The domain files `lifecycle.ts` and `system.ts` sit behind that module, but this test does not import them directly.
- `@types` supplies `TaskKind` and `TaskLinkType`, which are used for expected kinds and link types.

## Notes
- The jurisdiction list is deliberately duplicated in the test rather than imported, so a change to the production constant is caught.
- The doc comment on `AGREED_PLUS_30` says "One day in milliseconds", which is a copy of the `DAY_MS` comment and does not describe that constant.
- The expected string `Received: not reported not reported, on payment id not reported` documents the current output when the provider omits figures.
- One test cites `docs/modules/shop-tasks-todos.md#the-shop-s-to-dos` for the jurisdiction list.
