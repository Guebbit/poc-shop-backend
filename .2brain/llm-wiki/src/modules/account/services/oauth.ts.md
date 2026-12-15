---
source: src/modules/account/services/oauth.ts
source_sha256: e1c9fab895b6807dbe626b44f297a48d676f664058fd3310fbe4406893c55fed
context_sha256: 7cbd476c05656a2dd894996cc63b318707b3ab9b9b9cbfa45e7c393f330b6fdf
generated_at: 2026-12-14T11:38:44.692997+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/oauth.ts

## Purpose
Service layer for OAuth login/signup and for connecting a provider to an already signed-in account. It sits above the provider mechanics in `../oauth/` (which know nothing about `UserDocument`, audit or analytics). Per the module doc, login has three outcomes: an already-linked identity logs in, an email matching an existing account is refused (linking needs a signed-in session), and anything else signs up a fresh, password-less user. The login/signup half is mostly beyond the visible part of the file.

## Key elements
- **Error classes**, each mapped by the callback controller to a redirect code or reason:
  - `OAuthEmailUnverifiedError`: the provider does not claim the email is verified, and it matches an existing account. Redirects to `?error=email_unverified`.
  - `OAuthAccountUnverifiedError`: the existing account never proved its own address. This blocks pre-account-takeover. The victim's way in is the password reset (`password-reset.ts#completePasswordReset`). Redirects to `?error=account_unverified`.
  - `OAuthAccountUnavailableError`: the matched account is banned or soft-deleted. It is answered as `provider_error`.
  - `OAuthAccountExistsError`: the email matches a verified account but nobody is signed in. This follows NIST SP 800-63C-4 §3.8.1. Redirects to `?error=account_exists`.
  - `OAuthIdentityTakenError`: another account already holds the provider identity. Redirects to `?error=already_linked`.
  - `OAuthLinkExpiredError`: the link token is missing, spent or expired, or the session doesn't match. Redirects to `?error=link_expired`.
- `notifySignInMethod` (internal): fire-and-forget email to the account holder that a provider was connected or removed. A queue failure is only logged as a warning.
- `startOAuthLink(userId)`: issues a short-lived `oauth-link` token (`OAUTH_LINK_TOKEN_TYPE`, `OAUTH_LINK_TTL_MS`) that the caller puts in a cookie.
- `linkProviderToSignedInAccount(linkToken, sessionUserId, provider, identity, context)`: finishes the connect flow. It:
  1. Finds the live token, and requires `sessionUserId` to equal the token's user.
  2. Requires the user to be authenticatable.
  3. Refuses an identity owned by another account.
  4. Spends the token and links the identity in one `spendThen` transaction.
  5. Audits `AUTH_OAUTH_LINKED` and sends the notification mail.
  
  It returns the `UserDocument`. If the account already holds this provider, it returns without recording anything.
- A trailing helper (partly visible) normalizes provider claims, returning `undefined` for missing or blank values.

## Relationships
- `src/modules/account/controllers/get-oauth-callback.ts` is the sole intended caller. It translates the errors into redirects. The function is marked `@internal` and kept off `accountService` because it trusts an identity the callback exchanged.
- `src/modules/account/oauth/providers/port.ts` supplies the `OAuthIdentity` type.
- `src/modules/account/audit.ts` supplies `accountAuditActions` and `src/modules/account/analytics.ts` supplies the analytics events. These are imported alongside `src/infrastructure/observability/audit.ts` (`recordAudit`) and `src/infrastructure/observability/analytics/index.ts` (`emitAnalyticsEvent`, `buildAnalyticsBase`).
- `src/modules/account/services/caller.ts` supplies `recordAccountAudit`, which records the `AUTH_OAUTH_LINKED` audit row.
- `src/modules/account/emails.ts` supplies `signInMethodChangedEmail`, `recipientLocale`, `greetableName` and the `SignInMethodChange` type. `./mail` sends the mail.
- `./tokens` supplies `issueToken`, `findLiveToken` and `spendThen`. `../token-types` supplies the token constants.
- `@modules/users` and `@modules/users/friends/account` (`accountUserService`) provide `findByOAuthIdentity` and `linkOAuthAccount`.
- `src/infrastructure/persistence/mongo-errors.ts` supplies `isDuplicateKey`, which detects a race on the unique `users_oauth_identity` index.
- `src/infrastructure/adapters/logger.ts` is used for warnings.
- `src/infrastructure/i18n/index.ts` provides `getCurrentLocale`. `src/infrastructure/i18n/context.ts` is also a neighbor.
- `src/infrastructure/adapters/image-store.ts` and `src/infrastructure/adapters/remote-image.ts` (rehosting provider avatars) and `src/modules/account/consent-record.ts` (`termsAcceptance`) are imported. They are presumably used by the signup path, which is not visible here.

## Notes
- In `linkProviderToSignedInAccount`, every refusal happens before the token is spent, so a refused attempt leaves the token live.
- The browser's session user must match the token's user. A planted cookie therefore cannot link a victim's identity to the account that minted the token.
- A session mismatch is deliberately reported as `OAuthLinkExpiredError`, because the frontend has one message for it and a new reason code would be a contract change.
- A duplicate-key error during the link write is mapped to `OAuthIdentityTakenError`. The token spend rolls back in that case.
- If the spend returns `undefined` (a twin request won), the result is `OAuthLinkExpiredError`.
