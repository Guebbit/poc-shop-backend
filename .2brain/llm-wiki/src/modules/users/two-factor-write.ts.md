---
source: src/modules/users/two-factor-write.ts
source_sha256: aff72c02dcabed51213a49e2a373181d52ae8b083a6f221c2e182d06799c6dd4
context_sha256: 7fd3a334a8449074a4d53712b4e2a0274a6c4c28a8f96b6e1225b653464ea52d
generated_at: 2026-12-14T14:49:07.420252+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/two-factor-write.ts

## Purpose
Represents one account's 2FA write as data: what a request changed on its loaded user document, and the single atomic `updateOne` that applies only that change. It exists instead of `save()` because `save()` `$set`s the whole `twoFactorMethods` array as loaded. That wrote stale TOTP steps back (an RFC 6238 §5.2 replay) and made concurrent requests touching different methods fail each other with version errors. See `docs/modules/account-two-factor.md#concurrent-writes`.

## Key elements
- **`planTwoFactorWrite(user, options)`**: diffs the loaded `UserDocument` into a `TwoFactorWrite`. Entries without an `_id`, or with `$isNew`, go into `added` and are written whole. Existing entries with modified fields become `EntryChange`s, and empty changes are filtered out. Account-level modified paths go into `set` and `unset`.
- **`TwoFactorWrite`**: the plan, with these fields:
  - `changed`
  - `added`
  - `dropped` (a list of method names, or `'all'`)
  - `set` and `unset` (account-level)
  - `discardCodesIfDisarmed`
  - optional `mintCodes`
- **`EntryChange`**: a per-entry diff. It holds the entry's `id` plus `set` and `unset` field maps, so the update finds the entry by id and a concurrent re-order cannot misdirect it.
- **`TwoFactorWriteOptions`**: the extras a caller adds to a plan: `dropped`, `discardCodesIfDisarmed` and `mintCodes`.
- **`MintedBackupCodes`**: `{ salt, digests }`. It is a first backup-code set, stored only if the account holds none when the write lands.
- **`TwoFactorWriteOutcome`**: what the document held after the atomic write: `enabledAt`, `backupCodeSalt` and `backupCodeCount`.
- **`markEntryWritten(entry)`**: clears the modified marks on an entry's assigned fields. It is for fields written through another path.
- **`settleTwoFactorWrite(user)`**: after a write lands, unmarks all modified paths and sets each entry's `$isNew` to false, so the next plan starts clean.
- **`isEmptyWrite(write)`**: true when the plan changes nothing.
- **`ENTRY_FIELDS`** (internal): the entry fields a write may carry: `enrolledAt`, `secret`, `lastUsedStep`, `codeHash`, `codeExpiresAt`, `codeSentAt`, `codeAttempts`.
- **Pipeline builders** (`literal`, `patched`, `methodsAfter`): build the aggregation-pipeline stages. `methodsAfter` drops the dropped names and the names of added entries, patches changed entries by `_id` with `$switch`, `$mergeObjects` and `$unsetField`, then appends the new entries. The header names a `twoFactorWritePipeline` that ties these together. The visible content ends before it, so its exact shape is not documented here.

## Relationships
- Imports the `UserDocument` and `TwoFactorMethodRecord` types from `./model`. It reads `twoFactorMethods`, `directModifiedPaths()`, `modifiedPaths()`, `unmarkModified()` and `get()` on the loaded document.
- The header names `claimTotpStep` as the only thing allowed to claim a TOTP step. A write may only unset `lastUsedStep`. The prompt does not say which file defines `claimTotpStep`.
- The repository, the credentials service and `scripts/security/zammad-exposure.ts` are listed as graph neighbors. The visible part of this file does not show how it interacts with them.

## Notes
- `lastUsedStep` can only be unset by a write. `settable()` excludes it from `set`, so a request cannot overwrite a step that another request claimed.
- `twoFactorEnabledAt` and `authenticatorEnabledAt` are in `DERIVED_PATHS`. They are excluded from account-level changes because the database derives them from the stored array, and a copy's own value is only a guess.
- `$isNew` and `directModifiedPaths` on entries are read with `Reflect`. The typed records are plain objects, while the loaded array holds hydrated subdocuments.
- Values are wrapped in `$literal` so that strings starting with `$` are not treated as field paths.
- `$unsetField` needs MongoDB 5.0 or later.
- `isEmptyWrite` returns false when `dropped` is `'all'`.
