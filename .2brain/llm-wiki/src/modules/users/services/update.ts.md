---
source: src/modules/users/services/update.ts
source_sha256: 79e5ee037b98005a9ae6eef09740ff6d4cbdad6644c46e62c3e2299f05740359
context_sha256: 51ff38c4b91b80eeed42d5928fd291dfbb4a5d099320d6a6e7bbe377d5bc7b92
generated_at: 2026-12-14T14:42:20.479606+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/update.ts

## Purpose
Admin-side user update. It assigns changed fields onto a loaded user document and saves it in a transaction. It also enqueues an outbox event when personal data was rectified, cleans up a replaced avatar, and writes an audit row. Every service here returns a result envelope (`ResponseSuccess | ResponseReject`) instead of throwing.

## Key elements
- **`update(user, data, alsoInSave?)`** – exported, `@internal`. This is the step beneath `updateById` and `account`'s `updateOwnProfile`, and it does not do the staff-role check.
  - It assigns `username`, image fields (via `applyImageWriteback`), `locale`, `phone` (encrypted with `encryptPii` and `phoneAad(user.id)`), `website` and `analyticsConsent`.
  - `data` is `WithServerImage<Omit<UpdateUserByIdRequest, 'role'>>` plus an optional `analyticsConsent`.
  - `null` clears `locale`, `website` and `phone`. `undefined` leaves a field alone.
  - After the save commits, it calls `nudgeOutbox()` if any field changed.
- **`updateById(id, data, context)`** – exported. It runs `withClearedAccount(id, context, …)`, which loads the user and applies the staff-role protection, then calls `applyUpdate`.
- **`SaveHook`** – exported type, `(session: ClientSession) => Promise<unknown>`. It is a caller's extra write that joins the update's transaction.
- **`rectifiedFields`** (private) – returns the `UserChangedField[]` among `username`, `phone`, `website` and `imageUrl` that the change-set really moves. It must be called before the data is assigned.
- **`announcing`** (private) – wraps the caller's hook so that, when fields changed, a `USER_PROFILE_CHANGED` outbox row is enqueued in the same session after the caller's own hook runs.
- **`saveInTransaction`** (private) – runs `withTransaction`, calls `rearmPrecondition()`, then `userRepository.save`, then the hook.
- **`saveThenClean`** (private) – after the save, removes the old avatar with `imageStore.remove`. It then calls `enqueueIfPending(saved)` and wraps the result with `generateSuccess`.
- **`applyUpdate`** (private) – computes `userAuditChanges` before updating, calls `update`, and on success calls `recordAudit` with `ADMIN_USER_UPDATED`.

## Relationships
- **Persistence and runtime:**
  - `userRepository` (`../repository`) saves the document.
  - `withTransaction` (`runtime/database`) provides the transaction.
  - `rearmPrecondition` (`persistence/versioning`) re-arms the `If-Match` check.
  - `clearedOrValue` (`persistence/changes`) turns `null` into an unset.
- **Image handling:** `imageStore` and `applyImageWriteback` (`adapters/image-store`) handle the avatar write-back and deleting the old file. `enqueueIfPending` comes from `./image`.
- **Security:** `encryptPii` (`security/pii-encryption`) encrypts the phone. `phoneAad` (`../model`) supplies its AAD.
- **Outbox and events:** `enqueueOutboxEvent` and `nudgeOutbox` (`kernel/outbox`) handle the outbox. `USER_PROFILE_CHANGED` and `UserChangedField` come from `../events`.
- **Model and presenter:** `UserDocument` (`../model`) is the document type. `readablePhone` (`../presenter`) gives the stored plaintext phone for comparison.
- **Audit:** `recordAudit` (`observability/audit`), `usersAuditActions` (`../audit`) and `userAuditChanges` (`./audit-changes`) produce the audit row.
- **Account protection:** `withClearedAccount` (`./cleared-account`) loads the user and applies the staff-role protection for `updateById`.
- **HTTP responses:** `generateSuccess` and the response types come from `infrastructure/http/response`.

## Notes
- **Consent:** `analyticsConsent` is not in the admin contract. Only `account`'s self-service profile update passes it. It is applied only when it is absent from the stored record or differs from the stored value, and `analyticsConsentAt` is then reset to now.
- **Rectification detection:** Only real changes to personal data trigger `user.profile_changed` (GDPR Art. 19). The phone is encrypted with a random IV, so `rectifiedFields` compares plaintexts. A `null` phone counts as changed whenever one is stored, even if it is unreadable.
- **Transaction retries:** `rearmPrecondition()` runs inside the transaction callback because the transaction may re-run on a transient conflict. Each attempt must check `If-Match` against the row it holds.
- **Ordering:**
  - The outbox row is enqueued inside the transaction, after the caller's hook, so it commits atomically with the save.
  - `nudgeOutbox()` runs only after the commit.
  - The old avatar is deleted only after the save succeeds.
- **Audit order:** In `updateById`, the audit metadata is computed before `update` mutates the document. The audit row is recorded only when `result.success`.
- **Account loading:** `updateById` uses the plain finder. The pending address stays unloaded and out of the response.
