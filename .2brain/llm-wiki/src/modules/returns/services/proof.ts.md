---
source: src/modules/returns/services/proof.ts
source_sha256: fd1431ff1dfcc8f62a9e0f06c7a31c49ac9fe7afc8249c44ae737be207420db4
context_sha256: 20a879639a0a624a7ea4056dc7659fb7916cb55365aa42e6b4cfe001098baf3d
generated_at: 2026-12-14T14:04:54.332260+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/proof.ts

## Purpose
Records the buyer's proof of sending (carrier, reference, date on the carrier's document) against an approved return. The proof can be recorded once, and the return stays `approved` because the goods have not arrived yet. For a withdrawal, the proof opens the refund (Directive 2011/83/EU Art. 13(3): the shop may wait for the goods or the proof, whichever comes first). For a defective or wrong item, it only records the proof, unless staff set `refundOnProof`, which also opens the refund.

## Key elements
- `ProofOfSendingInput`: staff input with `sentAt`, `carrier`, `reference` and optional `refundOnProof`.
- `recordProofOfSending(id, input, context)`: the public entry point. It validates the input, loads the return and its order, stamps the proof, audits, and sends the opened refund. It returns the updated `ReturnDocument` or a rejection.
  - 422 if `sentAt` is in the future (`RETURN_PROOF_DATE_INVALID`).
  - 404 if the return or its order is missing.
  - 422 if `refundOnProof` is set on a reason that is not a guarantee reason (`RETURN_REFUND_ON_PROOF_INVALID`).
  - 409 via `notReceivable()` if `returnLifecycle` does not allow `receive` for the status.
  - 409 `alreadyRecorded()` if a proof already exists (`RETURN_PROOF_ALREADY_RECORDED`).
- `stampProof` (internal): one `withTransaction` that does the following.
  1. Decides whether to open a refund: `proofOpensRefund(reason)` or `refundOnProof`.
  2. If so, locks the order row, loads the order's other returns, and calls `quote(...)` with a `'0'` handling deduction.
  3. Calls `returnRepository.claimProof`, a conditional write that stamps the proof, `refundOnProof` and, when quoted, `refundAmount` and `shippingRefund`.
  4. Appends a `proof_of_sending_recorded` timeline entry through the order service.
  5. Opens the return refund through the payment service, but only if `owesMoney(total, currency)`.
- `lostRace` (internal): when `claimProof` returns `null`, re-reads the return. It answers 409 `alreadyRecorded` if the proof is now set, otherwise `notReceivable`.
- `optionalDue` (internal): spreads the legal refund `due` deadline from `refundDueFor` only when one exists.

## Relationships
- **returns domain and repository**: uses `returnRepository` (`findById`, `lockOrder`, `findByOrderId`, `claimProof`), `returnLifecycle`, `proofOpensRefund`, `isGuaranteeReason`, `owesMoney` and `wireLines`. `notReceivable` and `quote` come from `./receive`, and `refundDueFor` from `./refund-due`.
- **`src/modules/orders/index.ts`**: provides `orderService` (used to load the order and append the timeline entry), `buyerIdOf`, and `ownOrderFlag` for audit metadata. The `OrderDocument` type also comes from here.
- **`src/modules/payments/index.ts`**: provides `paymentService`, which opens the return refund inside the transaction and sends the opened refund after the commit. The `OpenedReturnRefund` type is also used.
- **`src/modules/returns/audit.ts`**: supplies the `returnsAuditActions` action used for the audit entry when a proof is recorded.
- **infrastructure**:
  - `src/infrastructure/observability/audit.ts` provides `recordAudit`.
  - `src/infrastructure/runtime/database.ts` provides `withTransaction`.
  - `src/infrastructure/http/response.ts` provides `generateReject`, `generateSuccess` and `fieldError`.
  - `src/infrastructure/i18n/index.ts` provides `t` for messages.

## Notes
- The order lock and the zero-deduction quote are taken only when a refund will open. An impossible refused quote throws and aborts the transaction.
- A zero total, such as zero-priced lines, opens no refund record.
- The refund is sent after the commit. If sending is refused, the doc comment says the payment sweep handles it.
- The audit's `opensRefund` metadata reflects whether a refund record was actually opened, not just whether it was eligible.
- The future-date check runs before the existence check, so a bad date gives 422 even for an unknown return id.
- See `docs/modules/returns.md#the-refund-deadline` for the deadline rules.
