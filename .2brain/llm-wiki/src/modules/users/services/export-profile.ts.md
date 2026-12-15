---
source: src/modules/users/services/export-profile.ts
source_sha256: 5fd3931385afd3e3ad33cb8f982a829ac5f94874360dc223dd5155b543ab863e
context_sha256: 86f549f8660d2b6e6b89bbaa5b2b2436f1a1639f9549a3a9550b40aa75a8eefa
generated_at: 2026-12-14T14:39:31.199430+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/export-profile.ts

## Purpose
Builds the `profile` section of a user's personal-data export (GDPR Art. 15). It returns the account as its holder sees it on the account page, plus the date an owner-scheduled deletion falls due.

## Key elements
- `exportProfile(userId)`: the only export. Returns `Promise<AccountExportProfile | null>`.
  - Loads the account with `findByIdWithPendingEmail`. If the row is gone, it resolves `null`, and the `account` caller then answers 404.
  - Presents the document with `presentAccount(document, null)`.
  - Adds `purgeAt` as an ISO string only when the document has one.
  - Throws an `Error` if the document has a stored `phone` but the presented profile has none, because `presentAccount` omits a phone that no ring key can read.

## Relationships
- `./lookups`: `findByIdWithPendingEmail` supplies the account document.
- `../presenter`: `presentAccount` shapes the document into the account-page view. The `null` second argument is passed as-is.
- `@types` (`src/types/index.ts`): provides the `AccountExportProfile` return type.
- `src/modules/users/module.ts`: no interaction is visible in this file.

## Notes
- The export is deliberately stricter than the account pages. An unreadable stored phone fails the whole export instead of being silently left out, so the copy is never incomplete.
- The failure alerts staff with `account.export_failed`, as stated in the doc comment. The alert is not raised in this file.
- An account with no phone stored (`document.phone === undefined`) never triggers the error.
