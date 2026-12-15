---
source: src/modules/orders/services/purchase-hold-records.ts
source_sha256: 0b2adf8914796982ccd10a40709e74ddb356753988b69179c3115a841f35cbea
context_sha256: 476960a27c7fc6df8fd682ee9b2c90ff8015e8e293591546de56703252728d22
generated_at: 2026-12-14T13:26:17.290138+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/services/purchase-hold-records.ts

## Purpose
Holds the records-side operations for the purchase hold: a protective pause on checkout for one account. A hold is set by staff (`setPurchaseHold`) or automatically by the shop after repeated buyer cancellations (`takeAutomaticPurchaseHold`, called from `./purchase-hold`, which owns the count). Reads have no side effects. A hold is "in force" only while `until` is in the future, so expired holds need no sweep. Only checkout consults it. It never blocks paying an existing order, cancelling, a withdrawal, a return, or the account's own data rights.

## Key elements
- `purchaseHoldOf(userId, now?)`: returns the hold in force for a buyer, or `undefined`. It loads the record and applies `activeHoldOf`. Checkout calls it before holding any stock.
- `purchaseHoldCountingSince(userId)`: returns the date the cancellation count starts from, or `undefined` if nothing has ever reset it. It uses `countingSinceOf`.
- `PurchaseHoldBasis`: exported interface (`cancelCount`, `windowDays`). It carries the rule's numbers into an automatic hold's email.
- `notifyBuyer` (private): queues the "hold placed" email in the buyer's locale (the stored locale, else `getDefaultLocale()`). It includes the until date, reason, optional note, basis, and contact and privacy links. Any failure is logged and never raised.
- `listPurchaseHolds(query)`: a paginated staff list of accounts with a hold or review flag. It looks up each row's user with `userService.getById` and presents it with `presentHeldAccount`. Rows whose account is gone are dropped.
- `setPurchaseHold(id, input, context)`: places a manual `staff` hold, replacing any existing one.
  - Returns 422 if `until` is not in the future.
  - Returns 409 `ORDER_PURCHASE_HOLD_ALREADY_SET` if an identical staff hold (same `until` and note) is already in force.
  - Otherwise it writes through `purchaseHoldRepository.placeStaffHold` inside `announceInTransaction`.
  - It emits `PURCHASE_HOLD_REVIEW_CLEARED` if the row had a review flag.
  - It then emails the buyer and records an `ADMIN_ORDER_PURCHASE_HOLD_SET` audit.
- `liftPurchaseHold(id, context)`: ends a hold now, clears the review flag and restarts the cancellation count. It returns 409 `ORDER_PURCHASE_HOLD_NOT_SET` when there is neither a hold nor a flag to clear (`hasPurchaseHoldToClear`). It emits `PURCHASE_HOLD_REVIEW_CLEARED` when a flag was set. The audit metadata's `inForce` tells "lifted" from "reviewed, no hold in force".
- The imports show `takeAutomaticPurchaseHold` and `PURCHASE_HOLD_REVIEW_FLAGGED` are also used in this module. The visible part of the file does not show their code.

## Relationships
- **Domain** (`../domain`): `activeHoldOf`, `countingSinceOf` and `hasPurchaseHoldToClear` hold the "in force" logic and decide whether anything is left to clear.
- **Repository and presenter** (`../repository`, `../presenter`): persistence (`findByUserId`, `findPage`, `placeStaffHold`, `lift`) and the shaping of `HeldAccount` for responses.
- **`@kernel/outbox`**: `announceInTransaction` ties the repository write to the review-cleared event.
- **`../audit` and `@infrastructure/observability/audit`**: `ordersAuditActions` supplies the action names. `recordAudit` writes the audit rows.
- **`../config`**: `contactFrontendLink` builds the contact URL for the email.
- **`@infrastructure/adapters/mailer` and `logger`**: `enqueueEmail` queues the buyer's email. `logger` records failures to queue it.
- **`@infrastructure/i18n`**: `t` translates the error messages. `getDefaultLocale` supplies the fallback locale for the email.
- **`@infrastructure/http/response`**: `generateSuccess`, `generateReject` and `fieldError` build the responses.
- **`@infrastructure/persistence/search`**: pagination helpers for the staff list.
- **`@modules/users`**: `userService` and `privacyFrontendLink`. `withClearedAccount` (from `@modules/users/friends/orders`) checks the caller may manage the target account before the staff actions run. It returns 404 or 403 `ROLE_MANAGEMENT_REQUIRED`.

## Notes
- Expiry is checked at read time. There is no cleanup job.
- Buyer notification is fire-and-forget. A failed email never fails the request, because the hold is already stored.
- Refusals are returned as `ResponseReject` values, not thrown.
- A staff hold (or lift) clears any pending review flag. The event is emitted only if the prior row had `flaggedAt` set, so a review task can close.
- The email and the note are written for the buyer, with a reason and a way to contest it (GDPR Art. 22(3)).
