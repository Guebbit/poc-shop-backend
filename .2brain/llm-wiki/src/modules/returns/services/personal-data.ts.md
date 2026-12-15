---
source: src/modules/returns/services/personal-data.ts
source_sha256: 585849b8dc0dcee875870a0911b997d6783abdef3d7d2ff5576027c1eea426ca
context_sha256: fcb99037f9b52cb42fb240cf39ff92c65ea90e411dca3fcdbad7f043e73c86ae
generated_at: 2026-12-14T14:04:23.254197+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/services/personal-data.ts

## Purpose
Builds the returns module's section of the `POST /account/export` personal-data export (wired in via `personalData` in `module.ts`). It collects every return belonging to a given account and maps each to a safe export shape. It deliberately provides no `erase`: a return is keyed by `orderId` and stores no `userId`, so once `orders` has detached the user id from the order there is nothing left to unlink. Returns are kept as legal and accounting records (the Art. 17(3)(b)/(e) retention exemption, same as `invoicing`).

## Key elements
- `collectPersonalData(userId)` — exported. Gets the account's order ids from the orders module's `orderService.ownOrderIds`, loads the matching returns via `returnRepository.findByOrderIds`, and maps them through `toExportReturn`. Returns `Promise<ExportReturn[]>`.
- `toExportReturn(returned)` — module-private mapper from `ReturnDocument` to `ExportReturn`:
  - Always included: `id`, `orderId`, `status`, `reason`, and `lines` (`productId`, `quantity`, `title`).
  - Included only when present: `note`, `declineReason`, `declineMessage`, `createdAt` (as an ISO string).
  - Ids are converted to strings. The deciding staff member's id is never exposed.

## Relationships
- `src/modules/orders/index.ts` — imported as `@modules/orders`; provides `orderService`, the only way to link a user to returns, since returns hold no user id.
- `src/modules/returns/repository.ts` — provides `returnRepository`, which fetches the returns for those order ids.
- `src/modules/returns/model.ts` — supplies the `ReturnDocument` type.
- `src/types/index.ts` — supplies the `ExportReturn` type (imported as `@types`).
- `src/modules/returns/module.ts` — registers this file's `collectPersonalData` as the module's `personalData` section.
- `src/modules/returns/tests/integration/service.test.ts`, `src/modules/delivery/tests/unit/fulfillment.test.ts` and `src/modules/payments/tests/unit/dispute-end.test.ts` are listed as neighbors, but their interactions aren't visible in this file.
- `src/modules/orders/services/index.ts` and `src/modules/returns/services/index.ts` are also graph neighbors; this file doesn't import them directly.

## Notes
- The decline fields are exported because they are also mailed to the customer and shown on their own `GET /returns`. Staff identity is excluded.
- If a user's orders have already had their `userId` detached, those returns can no longer be found by this export.
