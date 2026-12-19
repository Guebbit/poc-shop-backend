---
source: src/modules/account/openapi.yaml
generated_at: 2026-12-19T11:14:21.680305+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/openapi.yaml

## Purpose
OpenAPI 3.1 contract fragment for the `account` module ("account — module contract", version `0.1.0`). It describes the module's operations for authentication and for the signed-in user's own account. A bundler combines it with the shared root contract. It also holds module-specific error codes and a personal-data export section.

## Key elements
- **`tags`**: `Auth` (sign up, log in, refresh/end a session, email-based recovery and verification) and `Account` (profile, credentials, two-factor, data export and deletion). Both have `x-family: Core`.
- **`x-error-codes`**: module-level error catalogue with HTTP status and description. These are `EMAIL_ALREADY_CURRENT`, `EMAIL_ALREADY_USED`, `EMAIL_ALREADY_VERIFIED`, `EMAIL_CHANGE_ALREADY_PENDING` and `TWO_FACTOR_FACTORS_OFF`. The catalogue also has the 429 codes `EMAIL_CHANGE_TOO_SOON`, `EMAIL_VERIFY_RESEND_TOO_SOON` and `TWO_FACTOR_RESEND_TOO_SOON`, which carry `details.retryAfter`.
- **`x-personal-data`**: adds a `sessions` section (array of `ExportSession`) to `AccountExportResponse` for `POST /account/export`. Removing the module removes the section.
- **`/account`**, marked `x-versioned: [get, put, patch]`:
  - `GET` (`getAccount`) returns `AccountView`: the profile plus `abilities` and `activity`. The client's `abilities` copy is advisory only, and the server re-checks every request.
  - `PUT` (`replaceAccount`) replaces the writable profile fields as JSON or multipart. `analyticsConsent` is required. An omitted optional field is cleared, and the image is cleared only by an explicit `imageUrl: null`.
  - The `patch` operation (`updateAccount`) merges fields (RFC 7396) as JSON, `application/merge-patch+json` or multipart.
  - `DELETE` (`requestAccountDelete`) locks the account at once and returns 202 `AccountDeletion`. Erasure follows after `NODE_ACCOUNT_DELETION_GRACE_DAYS` (default 30, never more than one month). Until then the account can be restored by mailed link, by login, or by staff. It needs a critically fresh session, plus an `otp` proof if two-factor is armed (`401 REAUTH_REQUIRED`).
- **`/account/email-change`** (`POST`, `requestEmailChange`), marked `x-versioned: [post]`:
  - It holds the new address as `pendingEmail` and mails a 7-day undo link to the old address.
  - It requires a fresh session, plus an `otp` proof if two-factor is armed.
  - It documents 409 and 429 errors through per-operation `x-error-codes`.
  - Its 200 response is `AccountView`.
- **Local schemas**: `ReplaceAccountRequest(+Multipart)`, `UpdateAccountRequest(+Multipart)`, `RequestEmailChangeRequest`, `AccountDeletion` and `ExportSession` are referenced from this file.

## Relationships
- **`src/modules/account/openapi.root.yaml`**: the module-local root, presumably the entry point used to bundle this fragment. The visible content doesn't reference it directly, so this page can't confirm that.
- **`shared/contracts/spectral.yaml`**: a Spectral lint ruleset for the contracts. This file's `x-*` extensions and tag conventions are likely checked against it, but the visible content doesn't show that.
- **`src/modules/access/openapi.yaml`**: a sibling module contract. The visible content has no direct references to it. The `/users/{id}/restore` and admin `/users` endpoints are mentioned only in prose.

## Notes
- The `x-versioned` extension is a bundler instruction. For the listed methods it adds an `If-Match` parameter and a `412` response, plus `ETag` on 200s. On `/account/email-change` it adds `ETag` and `Content-Location` to 2xx responses.
- The `ETag` on `GET /account` has an edit part, which a role change moves, and a body part, which changes on every read through `lastActiveAt`. A stale `If-Match` therefore gets `412`.
- A non-passive `GET /account` counts as session activity.
- `email`, role and account state can't be changed through `PUT` or the `patch` operation. An `email` in the body gets a 422, like any unknown field.
- `PUT` and the `patch` operation sit behind `uploadLimiter` (see `routes.ts`), which is why they declare 429.
- Responses use relative `$ref`s into `../../../shared/contracts/openapi.root.yaml` (for `AccountView`, `Account` and shared responses such as `Unauthorized`, `ValidationError`, `TooManyRequests` and `Conflict`), so the file must stay at its current depth to resolve them.
