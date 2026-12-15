---
source: src/modules/returns/services/projection.ts
source_sha256: b4b4b757480ee795a4cd97155846b0c2711b4230e47c5da739b1bff2fda2ad07
context_sha256: 676704195c673e7887427f1e5606467a1a226f11e042c1db3fe0c6a98269092d
generated_at: 2026-12-14T14:04:35.606322+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/projection.ts

## Purpose
Keeps the `returnStatus` shown on an order in step with that order's returns. The `orders` module cannot read `returns`, so after any change to a return the owner (this module) reads its own returns, computes the status word, and reports it through `orders`' public API. The sync is idempotent, and failures are logged rather than thrown, because the next change re-stamps the status.

## Key elements
- `syncReturnStatus(orderId): Promise<void>` is the only export. It does the following:
  - Loads the order's returns and the order itself in parallel.
  - Does nothing if the order isn't found.
  - Collects the lines of `cancellation`-kind returns as `canceled`.
  - Computes the returnable quantities from the order's items, skipping lines excluded from withdrawal, minus `canceled`.
  - Calls `projectReturnStatus` with each return's `status`, `kind`, `remedy` and wire-format `lines`, plus those returnable quantities.
  - Reports the resulting status back to the order.
  - Catches every error and logs it with `logger.error`. The promise never rejects.

## Relationships
- **`src/modules/orders/index.ts`**: the public entry point of `orders`. This file imports `orderService` and `isExcludedFromWithdrawal` from it, and it is the only channel back to the order: it reads the order and writes the computed status through `orderService`. `isExcludedFromWithdrawal` is used to filter out excluded lines.
- **`src/modules/returns/repository.ts`**: `returnRepository` is used to load the returns for the order.
- **`src/modules/returns/domain/index.ts`**: supplies `projectReturnStatus`, `returnableLinesOf`, `returnableQuantities` and `wireLines`. The status projection and quantity helpers live in `src/modules/returns/domain/status-projection.ts` and `src/modules/returns/domain/quantities.ts`.
- **`src/infrastructure/adapters/logger.ts`**: used to log a failed report.
- **Sibling services** (`create.ts`, `decide.ts`, `receive.ts`, `close.ts`, `cancel.ts`, `cancel-remainder.ts`): these are the moves that change what a return holds, and the module doc says the status is re-synced after each one. The import graph shows them as neighbors of this file.

## Notes
- Excluded goods never come back, and units canceled before shipping never will. Neither is allowed to keep an order from reading `returned`. This is why excluded lines are dropped and `cancellation` lines are subtracted from the returnable quantities.
- The logging block is wrapped in `Stryker disable/restore` comments, so mutation testing skips it.
- Further background is in `docs/modules/returns-statuses-and-cancellation.md#the-statuses-beside-the-order-s-own`.
