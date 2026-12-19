---
tags:
  - 2brain
  - 2brain/module
  - project/target-repo
type: module
module: src/modules/account/controllers/
files: 44
updated: 2026-12-19T12:54:47.324004+00:00
---

# src/modules/account/controllers/

## Purpose

This directory holds the Express HTTP controllers for the `/account` API. They cover profile, sessions, login and logout, password flows, email change, OAuth linking, two-factor authentication, re-authentication, data export, and account deletion and restore. Most controllers are thin adapters. They validate the request, call `accountService` or `twoFactorService`, and shape the response. A few also emit metrics or audit events, or re-issue the caller's session. Files are named by HTTP verb and action (`get-…`, `post-…`, `delete-…`).

## Key parts

- **Session and login**
  - `post-login.ts` is the entry point. It validates `remember`/`transport`, delegates the credential check, and either issues a session or returns a 2FA or pending-deletion challenge. It also emits metrics, audit and analytics.
  - `post-login-2fa.ts`, `post-login-2fa-send.ts` and `post-login-restore.ts` are the follow-up steps for those challenges.
  - `post-logout.ts` and `post-logout-everywhere.ts` end the current session or all sessions.
  - `get-refresh-token.ts` exchanges the refresh cookie for a new access token (`jwt` mode only).
  - `get-session.ts`, `get-sessions.ts`, `delete-session.ts` and `post-session-touch.ts` list, read, revoke and touch the caller's own sessions.
- **Profile and account lifecycle**
  - `get-account.ts` returns the full profile, read fresh, with abilities and the idle clock.
  - `delete-account.ts` locks the account and schedules erasure.
  - `post-account-restore.ts` cancels a scheduled deletion using a mailed token.
  - `post-account-export.ts` and `get-account-export.ts` request an export, report its status and stream the finished file.
- **Password and email**
  - `post-password-change.ts`, `post-password-check.ts`, `post-reset-request.ts` and `post-reset-confirm.ts` handle password change, breach check and reset.
  - The `*-email-change*` files cover requesting, confirming, resending, undoing and cancelling an email change.
- **Re-authentication**
  - `get-reauth-methods.ts`, `post-reauth.ts` and `post-reauth-method-send.ts` answer the `401 REAUTH_REQUIRED` challenge raised by `requireFreshAuth`.
- **Two-factor management**
  - `get-2fa.ts` and the `post-2fa-*` files cover status, setup, confirm, send, method removal, disable and backup-code regeneration.
  - Operations that revoke sessions (confirm, disable) re-issue the caller's session so they stay signed in.
- **OAuth**
  - `get-oauth-start.ts` and `get-oauth-callback.ts` run the login flow. Start redirects to the provider. The callback validates state and PKCE, then links, logs in or creates an account. It redirects to the frontend with `?error=<code>` on most failures.
  - `post-oauth-link-start.ts`, `get-oauth-links.ts` and `delete-oauth-link.ts` manage links on a signed-in account. Link start returns JSON with an `authorizeUrl`.

## How it connects

- **`src/modules/account/`** is the parent module. Controllers call its `accountService` and `twoFactorService`, and business logic, mail and state changes live there, not in this directory. `requestExport` is also called from here.
- **`src/modules/users/`** is a related module. The profile is read fresh from the users collection, through `accountService.getOwnProfile`, because the JWT carries only id, email, username and admin.
- **`src/infrastructure/`** and the wider **`src/`** are shared support code. The evidence mentions metrics, audit, analytics, session cookies and the `requireFreshAuth` middleware. Routes and middleware are mounted elsewhere, not in these files.

## Where to start

- `post-login.ts` shows the typical controller pattern (validate, delegate, issue session) plus the challenge branches and the observability emitted at this layer.
- `get-account.ts` is a small, representative read endpoint and a good model for the thin-adapter style.

## Connected modules
```mermaid
flowchart LR
    m_src_modules_account_controllers["src/modules/account/controllers/"]
    m_scripts["scripts/<br/>129 files"]
    m_src["src/<br/>46 files"]
    m_src_infrastructure["src/infrastructure/<br/>168 files"]
    m_src_modules["src/modules/<br/>301 files"]
    m_src_modules_account["src/modules/account/<br/>220 files"]
    m_src_modules_users["src/modules/users/<br/>97 files"]
    m_src_modules_account_controllers --- m_scripts
    m_src_modules_account_controllers --- m_src
    m_src_modules_account_controllers --- m_src_infrastructure
    m_src_modules_account_controllers --- m_src_modules
    m_src_modules_account_controllers --- m_src_modules_account
    m_src_modules_account_controllers --- m_src_modules_users
    style m_src_modules_account_controllers stroke-width:3px
```

[[target-repo_scripts|scripts/]] · [[target-repo_src|src/]] · [[target-repo_src_infrastructure|src/infrastructure/]] · [[target-repo_src_modules|src/modules/]] · [[target-repo_src_modules_account|src/modules/account/]] · [[target-repo_src_modules_users|src/modules/users/]]

## Files
- `src/modules/account/controllers/delete-account.ts` — Express controller for `DELETE /account`. The authenticated user locks their own account and schedules its erasure. It responds `202` with the request and purge dates and clears the session cookie, because the account's sessions are invalidated by the same write.
- `src/modules/account/controllers/delete-email-change.ts` — Express controller for `DELETE /account/email-change`. It is a thin HTTP adapter that cancels a user's pending email change by delegating to `accountService.cancelPendingEmailChange`.
- `src/modules/account/controllers/delete-oauth-link.ts` — Express controller for `DELETE /account/oauth/links/{provider}`. It is a thin HTTP adapter over `accountService.unlinkOAuthProvider`. It disconnects one OAuth provider from the caller's account and returns the caller's updated list of links.
- `src/modules/account/controllers/delete-session.ts` — Express controller for `DELETE /account/sessions/:sessionId`. It is a thin HTTP adapter that lets an authenticated user revoke one of their own sessions ("log out that device") by delegating to `accountService.sessionRevoke`.
- `src/modules/account/controllers/get-2fa.ts` — Express controller for `GET /account/2fa`. It is a thin HTTP adapter that returns the caller's own second factors and the ones they could still add, by delegating to `twoFactorService.twoFactorStatus`.
- `src/modules/account/controllers/get-account-export.ts` — Express controllers for the account data export: one reports the status of the caller's export, the other streams the finished export file to its owner as a JSON download. The file route is protected by `requireFreshAuth` (mounted elsewhere, on the route), which is the identity proof. The service's ownership query is the authorization.
- `src/modules/account/controllers/get-account.ts` — Express controller for `GET /account`. It is a thin HTTP adapter over `accountService.getOwnProfile`. It returns the authenticated user's full profile, read fresh from the users collection. The JWT only carries id, email, username and admin, so echoing it would drop `verifiedAt` and `locale`. The response also includes the caller's abilities and idle clock, so a signed-in page reload needs no second call.
- `src/modules/account/controllers/get-oauth-callback.ts` — Express controller for `GET /account/oauth/:provider/callback`, the URL a provider's consent screen redirects the browser back to. It validates the CSRF state, exchanges the authorization code (with PKCE), then either links the identity to a signed-in account or logs in or creates an account. Only three outcomes reach the caller directly: a 404 for an unconfigured provider, a 400 for a bad state or verifier, or a 302 to the frontend. All other failures redirect to the frontend with `?error=<code>`, because the browser is mid-navigation and cannot read a JSON body.
- `src/modules/account/controllers/get-oauth-links.ts` — Controller for `GET /account/oauth/links`. It is a thin HTTP adapter that returns the authenticated caller's connected sign-in providers, with when each was connected, by delegating to `accountService.listOAuthLinks`.
- `src/modules/account/controllers/get-oauth-start.ts` — Controller for `GET /account/oauth/:provider`. It starts an OAuth login by setting the cookies the callback will need and redirecting (302) the browser to the provider's consent screen. Unlike the other routes in this module, it answers with a redirect rather than a JSON envelope.
- `src/modules/account/controllers/get-reauth-methods.ts` — Controller for `GET /account/reauth`. It is a thin HTTP adapter over `accountService.reauthMethods`. It reports which ways the caller's account can answer a `401 REAUTH_REQUIRED` challenge.
- `src/modules/account/controllers/get-refresh-token.ts` — Express controller for `POST /account/refresh`. It is a thin HTTP adapter over `accountService.refreshAccessToken`. It exchanges the refresh cookie for a new short-lived access token and rotates the refresh cookie in the same response. It is available in `jwt` session mode only.
- `src/modules/account/controllers/get-session.ts` — Express controller for `GET /account/sessions/:sessionId`. It is a thin HTTP adapter that returns one of the caller's own live sessions by delegating to `accountService.sessionGet`. Someone else's session id, an ended session, an invented id and a malformed id all produce the same 404.
- `src/modules/account/controllers/get-sessions.ts` — Controller for `GET /account/sessions`. It is a thin HTTP adapter that returns the caller's live sessions by delegating to `accountService.sessionsList`.
- `src/modules/account/controllers/post-2fa-backup-codes.ts` — Express controller for `POST /account/2fa/backup-codes`. It is a thin HTTP adapter over `twoFactorService.regenerateBackupCodes`. The endpoint mints a fresh set of ten backup codes and discards the old ones. Per the doc comment, it requires fresh critical auth and a valid 2FA code, for the same reasons `post2faDisable` gives.
- `src/modules/account/controllers/post-2fa-confirm.ts` — HTTP controller for `POST /account/2fa/methods/{method}/confirm`. It is a thin adapter over `twoFactorService.confirmTwoFactorMethod`. It arms a pending two-factor method using a code the caller received, and returns backup codes when the account had none at the time the method was armed. It also re-issues the caller's session, because arming a factor revokes all existing sessions.
- `src/modules/account/controllers/post-2fa-disable.ts` — Express controller for `POST /account/2fa/disable`. It is a thin HTTP adapter over `twoFactorService.disableTwoFactor`: it validates the body, calls the service, records a metric, and re-issues a session so the caller stays logged in after the service revokes all sessions.
- `src/modules/account/controllers/post-2fa-method-remove.ts` — Express controller for `POST /account/2fa/methods/{method}/remove`. It is a thin HTTP adapter over the two-factor service's method-removal operation. It removes one two-factor method and leaves the others active. It requires fresh critical auth and a valid code, so a stolen but fresh session can't strip factors off one at a time.
- `src/modules/account/controllers/post-2fa-method-send.ts` — Thin HTTP controller for `POST /account/2fa/methods/{method}/send`. It mails the signed-in caller a code for one armed, delivered 2FA method, so someone holding only that factor can prove possession before changing their factors. It validates the path parameter and delegates to `twoFactorService.sendMethodCode`.
- `src/modules/account/controllers/post-2fa-setup.ts` — HTTP controller for `POST /account/2fa/methods/{method}/setup`. It is a thin adapter that validates the request and delegates to `twoFactorService.setupTwoFactorMethod`. That call starts, or restarts, enrollment of one two-factor method for the authenticated account.
- `src/modules/account/controllers/post-account-export.ts` — Express controller for `POST /account/export`. It is a thin HTTP adapter that lets an authenticated caller request an export of their own data. It delegates to `requestExport` and replies `202 Accepted` while the file is built in the background. A link to the finished file is mailed when it is ready.
- `src/modules/account/controllers/post-account-restore.ts` — Express controller for `POST /account/restore`. It consumes the one-time restore token from a mailed link and cancels the account's scheduled deletion. The route is public because the token is the credential. It does not sign the user in.
- `src/modules/account/controllers/post-email-change-confirm.ts` — Express controller for `POST /account/email-change/confirm`. It spends a one-time `email-change` token from the request body and swaps the caller's `pendingEmail` into `email`. The endpoint is deliberately public, like `verify-confirm`: the token in the body is the credential, not a login. A `'verify'` token is refused, because the two token types prove different addresses and must not do each other's work.
- `src/modules/account/controllers/post-email-change-resend.ts` — Express controller for `POST /account/email-change/resend`. It is a thin HTTP adapter over `accountService.resendPendingEmailVerificationFor`. It mails the pending new email address a fresh verification link and answers with the seconds to wait before another resend, mirroring `POST /account/email-verification/resend`.
- `src/modules/account/controllers/post-email-change-undo.ts` — Express controller for `POST /account/email-change/undo`. It spends the one-time undo link sent to the old email address and reverts the account to its previous state. The endpoint is public: the `token` in the request body is the credential.
- `src/modules/account/controllers/post-email-change.ts` — Express controller for `POST /account/email-change`. It is a thin HTTP adapter over `accountService.requestEmailChange`. It validates the body, calls the service, and returns the updated account as a resource response. The mails and pending-change state belong to the service.
- `src/modules/account/controllers/post-login-2fa-send.ts` — Express controller for `POST /account/login/2fa/send`. It is a thin HTTP adapter over `twoFactorService.sendLoginCode`. It sends a fresh two-factor code (the doc comment says by mail or text) for a live login challenge. The endpoint is public, like the rest of the login flow, because the challenge token acts as the credential.
- `src/modules/account/controllers/post-login-2fa.ts` — Express controller for `POST /account/login/2fa`, the second step of a two-factor login. It verifies the challenge issued by `POST /account/login` together with the caller's code. On success it mints a session the same way `postLogin` does for an account with no second factor, or it returns a deletion-pending outcome.
- `src/modules/account/controllers/post-login-restore.ts` — Express controller for `POST /account/login/restore`, the final step of a sign-in by an account that is in its deletion grace period. It redeems the deletion "claim check" (challenge), which cancels the pending deletion, and then issues a session the same way `postLogin` does.
- `src/modules/account/controllers/post-login.ts` — Express controller for `POST /account/login`. It validates the optional `remember`/`transport` fields, delegates the credential check to the account service, and then either completes the login (issuing a session) or returns an intermediate challenge for 2FA or pending account deletion. Metrics, audit and analytics for success and failure are emitted here rather than in the service.
- `src/modules/account/controllers/post-logout-everywhere.ts` — HTTP controller for `DELETE /account/sessions`. It is a thin adapter that signs the caller out of every device by delegating to `accountService.logoutEverywhere`, then clears the caller's own refresh cookie and replies with no content.
- `src/modules/account/controllers/post-logout.ts` — Express controller for `POST /account/logout`. It is a thin HTTP adapter over `accountService.logoutCurrentSession`. It logs out only the current session and leaves other devices signed in.
- `src/modules/account/controllers/post-oauth-link-start.ts` — Controller for `POST /account/oauth/links/{provider}`. It starts connecting a sign-in provider to the caller's own, already signed-in account. Unlike the login-style `GET /account/oauth/:provider`, it answers JSON. The client receives an `authorizeUrl` and navigates the browser to it. The cookies set here are what the OAuth callback relies on when the browser returns from the provider.
- `src/modules/account/controllers/post-password-change.ts` — Express controller for `POST /account/password`. It is a thin HTTP adapter over the account service's `passwordChangeWithCurrent`. It lets an authenticated user change their password by proving the current one, with no email round-trip (unlike the reset flow). The service revokes every other session, and the controller re-issues the caller's own session so they aren't signed out of the tab they're using.
- `src/modules/account/controllers/post-password-check.ts` — Express controller for `POST /account/password/check`. It tells a client whether a candidate password appears in known breaches. The endpoint is advisory only and unauthenticated, because signup needs it before an account exists. It never blocks anything. The four password-SET paths remain the real gate and re-check server-side whatever this endpoint returns.
- `src/modules/account/controllers/post-reauth-method-send.ts` — HTTP controller for `POST /account/reauth/methods/{method}/send`. It is a thin adapter over `accountService.sendReauthCode`. It mails an account that has no password the code it needs to pass step-up (re-authentication).
- `src/modules/account/controllers/post-reauth.ts` — Express controller for `POST /account/reauth`, a thin HTTP adapter over `accountService.reauth`. It answers a `401 REAUTH_REQUIRED` challenge from `requireFreshAuth`: the caller re-proves their identity (password, or a mailed code for accounts without a password), and their session is re-minted with a fresh `auth_time` without ending it.
- `src/modules/account/controllers/post-reset-confirm.ts` — Express controller for `POST /account/password/reset/confirm`. It validates the request body, asks the account service to spend the one-time reset token and set the new password, then responds with 204 No Content. The reset token comes from the link in the email sent to the user.
- `src/modules/account/controllers/post-reset-request.ts` — Express controller for `POST /account/password/reset`. It is a thin HTTP adapter over `accountService.requestPasswordReset`. It validates the body shape and then answers with the same empty response at once, whether or not the email belongs to an account. This prevents user enumeration through response content or response time.
- `src/modules/account/controllers/post-session-touch.ts` — Express controller for `POST /account/sessions/current/touch`. It counts the caller's session as active and returns its idle clock, so a client can show a "still there?" prompt based on server-side numbers.
- `src/modules/account/controllers/post-signup.ts` — Express controller for `POST /account/signup`. It is a thin HTTP adapter over `accountService.signup`. It accepts JSON only, with no image upload, because an unregistered caller writes nothing to the store. On success it queues a verification email, starts a session through cookies, and answers 201 with the new `Account`.
- `src/modules/account/controllers/post-verify-confirm.ts` — Express controller for `POST /account/email-verification/confirm`. It spends a one-time email verification token (supplied in the request body) and marks the account's email as verified. The endpoint is deliberately public, like `password/reset/confirm` and `restore`: the token is the credential, not a login.
- `src/modules/account/controllers/post-verify-request.ts` — HTTP controller for `POST /account/email-verification/resend`. It is a thin adapter that re-sends the email verification link for the authenticated user (covering the case where the link sent at signup never arrived) by delegating to `accountService.requestEmailVerificationFor`.
- `src/modules/account/controllers/update-account.ts` — Defines the HTTP controllers for `PUT /account` (replace) and `PATCH /account` (merge). Both act on the caller's own account. The request carries no id, so the id comes from `request.authContext.id`. The file configures the shared `createUpdateController` factory and doesn't implement update logic itself. Email is not editable here. It changes only through `POST /account/email-change`.

---
[[target-repo_INDEX|← target-repo index]]
