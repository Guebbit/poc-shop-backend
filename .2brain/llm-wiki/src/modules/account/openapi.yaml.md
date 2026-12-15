---
source: src/modules/account/openapi.yaml
source_sha256: a95ea7a0b00a25ad201cfe0efb3b3896c25a3381702b6dc5c0baf896f4e3423a
context_sha256: e74b91e4d7cbb0c1faa66611d6730b19e1d74590293dc10ba4b40a6c872c4cf3
generated_at: 2026-12-14T11:34:04.205039+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/openapi.yaml

## Purpose
The account module's OpenAPI contract fragment (`openapi: 3.1.0`, title "account — module contract", version `0.1.0`). It declares the module's tags, error codes, personal-data export section and HTTP operations for authentication and for the signed-in user's own account. A bundler merges it with the shared root contract.

## Key elements
- **`tags`**: `Auth` (sign up, log in, refresh and end a session, recover or verify by email) and `Account` (profile, credentials, two-factor, data export and deletion). Both have `x-family: Core`.
- **`x-error-codes`**: the module's error catalog, each entry with an HTTP status and a description.
  - 409: `EMAIL_ALREADY_CURRENT`, `EMAIL_ALREADY_USED`, `EMAIL_ALREADY_VERIFIED`, `EMAIL_CHANGE_ALREADY_PENDING`.
  - 429, with `details.retryAfter`: `EMAIL_CHANGE_TOO_SOON`, `EMAIL_VERIFY_RESEND_TOO_SOON`, `TWO_FACTOR_RESEND_TOO_SOON`.
  - 422: `TWO_FACTOR_FACTORS_OFF`.
- **`x-personal-data`**: adds a `sessions` array of `ExportSession` to `AccountExportResponse` (`POST /account/export`). Removing the module removes the section.
- **`/account`** (`x-versioned: [get, put, patch]`):
  - `get` (`getAccount`) returns `AccountView`, which is the profile plus `abilities` and `activity`.
  - `put` (`replaceAccount`) replaces the profile. It takes JSON or multipart. `analyticsConsent` is required, and a null `imageUrl` clears the image.
  - `patch` (`updateAccount`) merges fields (RFC 7396). It takes JSON, merge-patch JSON or multipart.
  - `delete` (`requestAccountDelete`) locks the account at once and schedules erasure. It returns 202 `AccountDeletion`.
- **`/account/email-change`** (`post`, `requestEmailChange`): starts an email change, held as `pendingEmail` until confirmed. It returns `AccountView`.
- **Local schemas referenced**: `ReplaceAccountRequest`, `UpdateAccountRequest` (and their multipart variants), `AccountDeletion`, `RequestEmailChangeRequest`, `ExportSession`.
- Shared schemas and responses are referenced from `shared/contracts/openapi.root.yaml` (via a relative path): `AccountView`, `Account`, `Unauthorized`, `ValidationError`, `TooManyRequests`, `Conflict`.

## Relationships
- `openapi.root.yaml` in the same directory is the account module's root contract. This file is a fragment that the bundler merges with it. It is also the likely home of components that this file's `#/components/schemas/...` refs resolve to, though that is not visible in the excerpt.
- `src/modules/access/openapi.yaml` is a sibling module contract. The `/users/{id}/restore` and `/users` admin endpoints that the account descriptions point to belong to the access/admin side.
- `rules.breached-passwords.txt` is a related rules file in the module. The visible part of this contract does not reference it.

## Notes
- **Bundler directives:** `x-versioned` makes the bundler add `If-Match` and a 412 to the listed writes, and `ETag` to the 200s. On `/account/email-change` it adds `ETag` and `Content-Location` to the 2xx answers.
- **`x-error-codes` on operations:** operation-level `x-error-codes` maps a status to the codes it can carry, for example `'401': [REAUTH_REQUIRED]`.
- **Reauthentication:** deleting the account and requesting an email change both need a fresh session. An account with a second factor armed also needs an `otp` proof, otherwise the call answers `401 REAUTH_REQUIRED` with `details.methods`.
- **Client abilities:** the `abilities` in `GET /account` are advisory. The server re-evaluates every request.
- **Deletion grace:** the grace period is `NODE_ACCOUNT_DELETION_GRACE_DAYS`, 30 by default and never more than one calendar month. A deleted account can be restored by mail link, by signing in, or by staff.
- **Upload limiter:** `put` and `patch` on `/account` sit behind `uploadLimiter` (see `routes.ts`), which is why they document a 429.
- **Email field:** an `email` in a profile body is refused with 422. Email changes go through `POST /account/email-change`.
