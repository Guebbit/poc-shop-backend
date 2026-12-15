---
tags:
  - 2brain
  - 2brain/arch
  - project/target-repo
type: architecture
component: Application_Assembly_Security_Middleware
---

```mermaid
graph LR
    Account_Read_OAuth_2FA_Controller_Surface["Account Read & OAuth/2FA Controller Surface"]
    Account_Write_Lifecycle_Controller_Surface["Account Write & Lifecycle Controller Surface"]
    Application_Composition_Root_Security_Middleware_Chain["Application Composition Root & Security Middleware Chain"]
    Account_Read_OAuth_2FA_Controller_Surface -- "Consults the write-side deletion state machine to gate OAuth login completion" --> Account_Write_Lifecycle_Controller_Surface
    Application_Composition_Root_Security_Middleware_Chain -- "Routes, secures, and configures the read-side OAuth/2FA endpoint surface" --> Account_Read_OAuth_2FA_Controller_Surface
    Application_Composition_Root_Security_Middleware_Chain -- "Routes, rate-limits, and gates privileged write-side lifecycle operations" --> Account_Write_Lifecycle_Controller_Surface
```

## Details

The composition root that assembles the Express application and installs the cross-cutting security middleware chain. It defines APP_CONFIG_SLICES (the declarative config surface exposed at /config), builds the security.txt response, installs CORS / rate-limiting / raw-body-path / security-header middleware, exposes system routes (health probes, OAuth fake, config endpoint), and manages the worker process lifecycle (start/stop). This is the only layer permitted to import both src/infrastructure/ and src/modules/, making it the single binding point between infrastructure adapters and domain modules. It also owns the k8s probe wiring and the rate-limit budget type that drives per-route throttling.

### Account Read & OAuth/2FA Controller Surface
The read-side and OAuth/2FA flow controller surface of the account module. It handles all GET endpoints (account export status, 2FA status, OAuth links, sessions, OAuth callback) and the 2FA confirmation/disabling POST endpoints that complete an in-progress authentication flow. It also owns the fakeOAuthProvider development double used in test scenarios. This surface is the entry point for the OAuth redirect dance and the 2FA challenge-response cycle, bridging the browser's redirect flow with the account domain's session and credential state.

**Related Classes/Methods**:

- `src.modules.account.controllers.get-oauth-callback.getOAuthCallback`:99-356
- `src.modules.account.controllers.get-2fa.get2fa`:17-31
- `src.modules.account.controllers.post-2fa-confirm.post2faConfirm`:22-67
- `scenarios.support.doubles.account.oauth-fake.fakeOAuthProvider`:32-57
- `src.modules.account.controllers.get-sessions.getSessions`:17-27

**Source Files:**

- `scenarios/support/doubles/account/oauth-fake.ts`
  - `scenarios.support.doubles.account.oauth-fake.fakeOAuthProvider` (L32-L57) - Class
  - `scenarios.support.doubles.account.oauth-fake.fakeOAuthProvider.authorizeUrl` (L40-L41) - Method
  - `scenarios.support.doubles.account.oauth-fake.fakeOAuthProvider.exchangeCode` (L43-L56) - Method
- `src/modules/account/controllers/delete-email-change.ts`
  - `src.modules.account.controllers.delete-email-change.cancelPendingEmail` (L19-L29) - Class
  - `src.modules.account.controllers.delete-email-change.cancelPendingEmail.then() callback` (L24-L27) - Function
- `src/modules/account/controllers/get-2fa.ts`
  - `src.modules.account.controllers.get-2fa.get2fa` (L17-L31) - Class
  - `src.modules.account.controllers.get-2fa.get2fa.then() callback` (L22-L29) - Function
- `src/modules/account/controllers/get-account-export.ts`
  - `src.modules.account.controllers.get-account-export.getAccountExport` (L44-L82) - Class
  - `src.modules.account.controllers.get-account-export.getAccountExport.then() callback` (L49-L72) - Function
  - `src.modules.account.controllers.get-account-export.getAccountExport.catch() callback` (L73-L81) - Function
- `src/modules/account/controllers/get-oauth-callback.ts`
  - `src.modules.account.controllers.get-oauth-callback.signedInUserId` (L83-L90) - Class
  - `src.modules.account.controllers.get-oauth-callback.signedInUserId.then() callback` (L87-L88) - Function
  - `src.modules.account.controllers.get-oauth-callback.getOAuthCallback` (L99-L356) - Class
  - `src.modules.account.controllers.get-oauth-callback.then() callback` (L193-L202) - Function
  - `src.modules.account.controllers.get-oauth-callback.then() callback.then() callback` (L194-L201) - Function
  - `src.modules.account.controllers.get-oauth-callback.catch() callback` (L212-L234) - Function
  - `src.modules.account.controllers.get-oauth-callback.getOAuthCallback.then() callback` (L243-L312) - Function
  - `src.modules.account.controllers.get-oauth-callback.getOAuthCallback.then() callback.then() callback.then() callback` (L292-L299) - Function
  - `src.modules.account.controllers.get-oauth-callback.getOAuthCallback.then() callback.then() callback` (L303-L311) - Function
  - `src.modules.account.controllers.get-oauth-callback.getOAuthCallback.catch() callback` (L313-L355) - Function
- `src/modules/account/controllers/get-oauth-links.ts`
  - `src.modules.account.controllers.get-oauth-links.getOAuthLinks` (L17-L21) - Class
  - `src.modules.account.controllers.get-oauth-links.getOAuthLinks.then() callback` (L20-L20) - Function
- `src/modules/account/controllers/get-sessions.ts`
  - `src.modules.account.controllers.get-sessions.getSessions` (L17-L27) - Class
  - `src.modules.account.controllers.get-sessions.getSessions.then() callback` (L23-L25) - Function
- `src/modules/account/controllers/post-2fa-confirm.ts`
  - `src.modules.account.controllers.post-2fa-confirm.post2faConfirm` (L22-L67) - Class
  - `src.modules.account.controllers.post-2fa-confirm.post2faConfirm.then() callback` (L40-L64) - Function
  - `src.modules.account.controllers.post-2fa-confirm.post2faConfirm.then() callback.then() callback` (L43-L64) - Function
  - `src.modules.account.controllers.post-2fa-confirm.post2faConfirm.then() callback.then() callback.then() callback` (L57-L63) - Function
- `src/modules/account/controllers/post-2fa-disable.ts`
  - `src.modules.account.controllers.post-2fa-disable.post2faDisable` (L22-L58) - Class
  - `src.modules.account.controllers.post-2fa-disable.post2faDisable.then() callback` (L36-L55) - Function
  - `src.modules.account.controllers.post-2fa-disable.post2faDisable.then() callback.then() callback` (L39-L55) - Function
  - `src.modules.account.controllers.post-2fa-disable.post2faDisable.then() callback.then() callback.then() callback` (L52-L54) - Function
- `src/modules/account/controllers/post-2fa-method-send.ts`
  - `src.modules.account.controllers.post-2fa-method-send.post2faMethodSend` (L20-L33) - Class
  - `src.modules.account.controllers.post-2fa-method-send.post2faMethodSend.then() callback` (L28-L31) - Function
- `src/modules/account/controllers/post-account-export.ts`
  - `src.modules.account.controllers.post-account-export.postAccountExport` (L19-L31) - Class
  - `src.modules.account.controllers.post-account-export.postAccountExport.then() callback` (L24-L29) - Function
- `src/modules/account/controllers/post-email-change-confirm.ts`
  - `src.modules.account.controllers.post-email-change-confirm.postEmailChangeConfirm` (L26-L56) - Class
  - `src.modules.account.controllers.post-email-change-confirm.postEmailChangeConfirm.then() callback` (L38-L45) - Function
  - `src.modules.account.controllers.post-email-change-confirm.postEmailChangeConfirm.catch() callback` (L46-L55) - Function
- `src/modules/account/controllers/post-login-2fa-send.ts`
  - `src.modules.account.controllers.post-login-2fa-send.postLoginTwoFactorSend` (L23-L54) - Class
  - `src.modules.account.controllers.post-login-2fa-send.postLoginTwoFactorSend.then() callback` (L42-L49) - Function
  - `src.modules.account.controllers.post-login-2fa-send.postLoginTwoFactorSend.catch() callback` (L50-L53) - Function
- `src/modules/account/controllers/post-oauth-link-start.ts`
  - `src.modules.account.controllers.post-oauth-link-start.postOAuthLinkStart` (L37-L66) - Class
  - `src.modules.account.controllers.post-oauth-link-start.postOAuthLinkStart.then() callback` (L46-L64) - Function
- `src/modules/account/controllers/post-password-check.ts`
  - `src.modules.account.controllers.post-password-check.postPasswordCheck` (L16-L25) - Class
  - `src.modules.account.controllers.post-password-check.postPasswordCheck.then() callback` (L21-L23) - Function
- `src/modules/account/controllers/post-reauth.ts`
  - `src.modules.account.controllers.post-reauth.postReauth` (L25-L65) - Class
  - `src.modules.account.controllers.post-reauth.postReauth.then() callback` (L40-L60) - Function
  - `src.modules.account.controllers.post-reauth.postReauth.then() callback.then() callback` (L55-L58) - Function
  - `src.modules.account.controllers.post-reauth.postReauth.catch() callback` (L61-L64) - Function
- `src/modules/account/controllers/post-verify-confirm.ts`
  - `src.modules.account.controllers.post-verify-confirm.postVerifyConfirm` (L21-L45) - Class
  - `src.modules.account.controllers.post-verify-confirm.postVerifyConfirm.then() callback` (L33-L40) - Function
  - `src.modules.account.controllers.post-verify-confirm.postVerifyConfirm.catch() callback` (L41-L44) - Function
- `src/modules/account/oauth/providers/github.ts`
  - `src.modules.account.oauth.providers.github.githubApiGet` (L51-L64) - Class
  - `src.modules.account.oauth.providers.github.githubApiGet.then() callback` (L61-L64) - Function
  - `src.modules.account.oauth.providers.github.githubOAuthProvider` (L101-L130) - Class
  - `src.modules.account.oauth.providers.github.githubOAuthProvider.authorizeUrl` (L109-L115) - Method
  - `src.modules.account.oauth.providers.github.githubOAuthProvider.exchangeCode` (L117-L129) - Method
  - `src.modules.account.oauth.providers.github.exchangeCode.then() callback` (L119-L127) - Function
  - `src.modules.account.oauth.providers.github.exchangeCode.then() callback.then() callback` (L123-L123) - Function
  - `src.modules.account.oauth.providers.github.githubOAuthProvider.exchangeCode.then() callback.then() callback` (L124-L125) - Function
  - `src.modules.account.oauth.providers.github.githubOAuthProvider.exchangeCode.then() callback` (L129-L129) - Function
- `src/modules/account/oauth/providers/google.ts`
  - `src.modules.account.oauth.providers.google.googleOAuthProvider` (L63-L82) - Class
  - `src.modules.account.oauth.providers.google.googleOAuthProvider.authorizeUrl` (L70-L76) - Method
  - `src.modules.account.oauth.providers.google.googleOAuthProvider.exchangeCode` (L78-L81) - Method
  - `src.modules.account.oauth.providers.google.googleOAuthProvider.exchangeCode.then() callback` (L79-L80) - Function
- `src/modules/account/oauth/providers/port.ts`
  - `src.modules.account.oauth.providers.port.OAuthIdentity` (L13-L27) - Interface
  - `src.modules.account.oauth.providers.port.OAuthExpectation` (L30-L38) - Interface
  - `src.modules.account.oauth.providers.port.OAuthProvider` (L41-L69) - Interface
  - `src.modules.account.oauth.providers.port.OAuthProvider.authorizeUrl` (L55-L55) - Method
  - `src.modules.account.oauth.providers.port.OAuthProvider.exchangeCode` (L68-L68) - Method
- `src/modules/account/services/oauth.ts`
  - `src.modules.account.services.oauth.OAuthEmailUnverifiedError` (L38-L44) - Class
  - `src.modules.account.services.oauth.OAuthEmailUnverifiedError.constructor` (L40-L43) - Constructor
  - `src.modules.account.services.oauth.OAuthAccountUnverifiedError` (L57-L63) - Class
  - `src.modules.account.services.oauth.OAuthAccountUnverifiedError.constructor` (L59-L62) - Constructor
  - `src.modules.account.services.oauth.OAuthAccountUnavailableError` (L71-L77) - Class
  - `src.modules.account.services.oauth.OAuthAccountUnavailableError.constructor` (L73-L76) - Constructor
  - `src.modules.account.services.oauth.OAuthAccountExistsError` (L87-L95) - Class
  - `src.modules.account.services.oauth.OAuthAccountExistsError.constructor` (L89-L94) - Constructor
  - `src.modules.account.services.oauth.OAuthIdentityTakenError` (L102-L108) - Class
  - `src.modules.account.services.oauth.OAuthIdentityTakenError.constructor` (L104-L107) - Constructor
  - `src.modules.account.services.oauth.OAuthLinkExpiredError` (L114-L120) - Class
  - `src.modules.account.services.oauth.OAuthLinkExpiredError.constructor` (L116-L119) - Constructor
  - `src.modules.account.services.oauth.linkProviderToSignedInAccount` (L183-L237) - Class
  - `src.modules.account.services.oauth.linkProviderToSignedInAccount.then() callback` (L194-L237) - Function
  - `src.modules.account.services.oauth.linkProviderToSignedInAccount.then() callback.then() callback.spendThen() callback` (L208-L213) - Function
  - `src.modules.account.services.oauth.linkProviderToSignedInAccount.then() callback.then() callback.catch() callback` (L214-L221) - Function
  - `src.modules.account.services.oauth.linkProviderToSignedInAccount.then() callback.then() callback` (L223-L236) - Function
  - `src.modules.account.services.oauth.linkProviderToSignedInAccount.then() callback.then() callback.then() callback` (L232-L235) - Function
  - `src.modules.account.services.oauth.loginOrCreateFromOAuth` (L362-L420) - Class
  - `src.modules.account.services.oauth.loginOrCreateFromOAuth.then() callback` (L376-L420) - Function
  - `src.modules.account.services.oauth.loginOrCreateFromOAuth.then() callback.then() callback` (L391-L419) - Function
  - `src.modules.account.services.oauth.loginOrCreateFromOAuth.then() callback.then() callback.then() callback` (L406-L409) - Function
- `src/modules/account/services/two-factor-challenge.ts`
  - `src.modules.account.services.two-factor-challenge.buildLoginChallenge.ttlMs.armed.some() callback` (L75-L75) - Function
  - `src.modules.account.services.two-factor-challenge.buildLoginChallenge.ttlMs` (L75-L77) - Class

### Account Write & Lifecycle Controller Surface
The write-side and lifecycle controller surface of the account module. It handles all mutating operations: account deletion and restore, email change (initiate/confirm/undo/resend), 2FA setup (initiate, backup codes, method add/remove), OAuth link management, re-authentication, and password operations. It also owns the isUnrestrictedCaller role predicate that gates privileged operations. This surface enforces the account domain's state-machine transitions (e.g., pending email change → confirmed → undo window) and is the primary write path for the account bounded context.

**Related Classes/Methods**:

- `src.modules.account.controllers.delete-account.deleteAccount`:22-50
- `src.modules.account.controllers.post-email-change.postEmailChange`:21-39
- `src.modules.account.controllers.post-2fa-setup.post2faSetup`:22-42
- `src.modules.account.roles.isUnrestrictedCaller`:16-19
- `src.modules.account.controllers.post-account-restore.postAccountRestore`:20-38

**Source Files:**

- `src/modules/account/controllers/delete-account.ts`
  - `src.modules.account.controllers.delete-account.deleteAccount` (L22-L50) - Class
  - `src.modules.account.controllers.delete-account.deleteAccount.then() callback` (L28-L48) - Function
  - `src.modules.account.controllers.delete-account.deleteAccount.then() callback.then() callback` (L37-L47) - Function
- `src/modules/account/controllers/delete-oauth-link.ts`
  - `src.modules.account.controllers.delete-oauth-link.deleteOAuthLink` (L22-L40) - Class
  - `src.modules.account.controllers.delete-oauth-link.deleteOAuthLink.then() callback` (L29-L39) - Function
  - `src.modules.account.controllers.delete-oauth-link.deleteOAuthLink.then() callback.then() callback` (L36-L37) - Function
- `src/modules/account/controllers/get-account-export.ts`
  - `src.modules.account.controllers.get-account-export.getAccountExportStatus` (L22-L34) - Class
  - `src.modules.account.controllers.get-account-export.getAccountExportStatus.then() callback` (L27-L32) - Function
- `src/modules/account/controllers/get-account.ts`
  - `src.modules.account.controllers.get-account.getAccount` (L21-L50) - Class
  - `src.modules.account.controllers.get-account.getAccount.then() callback` (L29-L48) - Function
  - `src.modules.account.controllers.get-account.getAccount.then() callback.then() callback` (L45-L46) - Function
- `src/modules/account/controllers/get-reauth-methods.ts`
  - `src.modules.account.controllers.get-reauth-methods.getReauthMethods` (L17-L27) - Class
  - `src.modules.account.controllers.get-reauth-methods.getReauthMethods.then() callback` (L22-L25) - Function
- `src/modules/account/controllers/post-2fa-backup-codes.ts`
  - `src.modules.account.controllers.post-2fa-backup-codes.post2faBackupCodes` (L20-L44) - Class
  - `src.modules.account.controllers.post-2fa-backup-codes.post2faBackupCodes.then() callback` (L34-L42) - Function
- `src/modules/account/controllers/post-2fa-method-remove.ts`
  - `src.modules.account.controllers.post-2fa-method-remove.post2faMethodRemove` (L23-L63) - Class
  - `src.modules.account.controllers.post-2fa-method-remove.post2faMethodRemove.then() callback` (L41-L60) - Function
  - `src.modules.account.controllers.post-2fa-method-remove.post2faMethodRemove.then() callback.then() callback` (L44-L60) - Function
  - `src.modules.account.controllers.post-2fa-method-remove.post2faMethodRemove.then() callback.then() callback.then() callback` (L57-L59) - Function
- `src/modules/account/controllers/post-2fa-setup.ts`
  - `src.modules.account.controllers.post-2fa-setup.post2faSetup` (L22-L42) - Class
  - `src.modules.account.controllers.post-2fa-setup.post2faSetup.then() callback` (L34-L40) - Function
- `src/modules/account/controllers/post-account-restore.ts`
  - `src.modules.account.controllers.post-account-restore.postAccountRestore` (L20-L38) - Class
  - `src.modules.account.controllers.post-account-restore.postAccountRestore.then() callback` (L29-L33) - Function
  - `src.modules.account.controllers.post-account-restore.postAccountRestore.catch() callback` (L34-L37) - Function
- `src/modules/account/controllers/post-email-change-undo.ts`
  - `src.modules.account.controllers.post-email-change-undo.postEmailChangeUndo` (L22-L48) - Class
  - `src.modules.account.controllers.post-email-change-undo.postEmailChangeUndo.then() callback` (L35-L42) - Function
  - `src.modules.account.controllers.post-email-change-undo.postEmailChangeUndo.catch() callback` (L43-L47) - Function
- `src/modules/account/controllers/post-email-change.ts`
  - `src.modules.account.controllers.post-email-change.postEmailChange` (L21-L39) - Class
  - `src.modules.account.controllers.post-email-change.postEmailChange.then() callback` (L30-L37) - Function
  - `src.modules.account.controllers.post-email-change.postEmailChange.then() callback.then() callback` (L34-L35) - Function
- `src/modules/account/controllers/post-login-2fa.ts`
  - `src.modules.account.controllers.post-login-2fa.postLoginTwoFactor` (L36-L109) - Class
  - `src.modules.account.controllers.post-login-2fa.postLoginTwoFactor.then() callback` (L61-L104) - Function
  - `src.modules.account.controllers.post-login-2fa.then() callback.then() callback` (L75-L79) - Function
  - `src.modules.account.controllers.post-login-2fa.postLoginTwoFactor.then() callback.then() callback` (L88-L102) - Function
  - `src.modules.account.controllers.post-login-2fa.then() callback.then() callback.then() callback` (L95-L95) - Function
  - `src.modules.account.controllers.post-login-2fa.postLoginTwoFactor.then() callback.then() callback.then() callback` (L96-L102) - Function
  - `src.modules.account.controllers.post-login-2fa.postLoginTwoFactor.catch() callback` (L105-L108) - Function
- `src/modules/account/controllers/post-login-restore.ts`
  - `src.modules.account.controllers.post-login-restore.postLoginRestore` (L31-L71) - Class
  - `src.modules.account.controllers.post-login-restore.postLoginRestore.then() callback` (L47-L67) - Function
  - `src.modules.account.controllers.post-login-restore.postLoginRestore.then() callback.then() callback` (L58-L65) - Function
  - `src.modules.account.controllers.post-login-restore.then() callback.then() callback.then() callback` (L60-L60) - Function
  - `src.modules.account.controllers.post-login-restore.postLoginRestore.then() callback.then() callback.then() callback` (L61-L65) - Function
  - `src.modules.account.controllers.post-login-restore.postLoginRestore.catch() callback` (L68-L70) - Function
- `src/modules/account/controllers/post-login.ts`
  - `src.modules.account.controllers.post-login.postLogin` (L37-L141) - Class
  - `src.modules.account.controllers.post-login.postLogin.then() callback` (L84-L133) - Function
  - `src.modules.account.controllers.post-login.then() callback.then() callback` (L99-L101) - Function
  - `src.modules.account.controllers.post-login.postLogin.then() callback.then() callback` (L121-L131) - Function
  - `src.modules.account.controllers.post-login.then() callback.then() callback.then() callback` (L123-L123) - Function
  - `src.modules.account.controllers.post-login.postLogin.then() callback.then() callback.then() callback` (L124-L131) - Function
  - `src.modules.account.controllers.post-login.postLogin.catch() callback` (L134-L140) - Function
- `src/modules/account/controllers/post-logout-everywhere.ts`
  - `src.modules.account.controllers.post-logout-everywhere.postLogoutEverywhere` (L19-L37) - Class
  - `src.modules.account.controllers.post-logout-everywhere.postLogoutEverywhere.then() callback` (L22-L35) - Function
- `src/modules/account/controllers/post-password-change.ts`
  - `src.modules.account.controllers.post-password-change.postPasswordChange` (L26-L97) - Class
  - `src.modules.account.controllers.post-password-change.then() callback` (L50-L59) - Function
  - `src.modules.account.controllers.post-password-change.then() callback.then() callback` (L59-L59) - Function
  - `src.modules.account.controllers.post-password-change.postPasswordChange.then() callback` (L61-L92) - Function
  - `src.modules.account.controllers.post-password-change.postPasswordChange.then() callback.then() callback` (L75-L78) - Function
  - `src.modules.account.controllers.post-password-change.postPasswordChange.then() callback.catch() callback` (L79-L91) - Function
  - `src.modules.account.controllers.post-password-change.postPasswordChange.catch() callback` (L93-L96) - Function
- `src/modules/account/controllers/post-reset-confirm.ts`
  - `src.modules.account.controllers.post-reset-confirm.postResetConfirm` (L21-L57) - Class
  - `src.modules.account.controllers.post-reset-confirm.postResetConfirm.then() callback` (L43-L52) - Function
  - `src.modules.account.controllers.post-reset-confirm.postResetConfirm.catch() callback` (L53-L56) - Function
- `src/modules/account/controllers/post-session-touch.ts`
  - `src.modules.account.controllers.post-session-touch.postSessionTouch` (L18-L23) - Class
  - `src.modules.account.controllers.post-session-touch.postSessionTouch.then() callback` (L20-L22) - Function
- `src/modules/account/controllers/post-signup.ts`
  - `src.modules.account.controllers.post-signup.postSignup` (L31-L129) - Class
  - `src.modules.account.controllers.post-signup.postSignup.then() callback` (L55-L124) - Function
  - `src.modules.account.controllers.post-signup.postSignup.then() callback.catch() callback` (L96-L102) - Function
  - `src.modules.account.controllers.post-signup.postSignup.then() callback.then() callback` (L116-L123) - Function
  - `src.modules.account.controllers.post-signup.postSignup.catch() callback` (L125-L128) - Function
- `src/modules/account/roles.ts`
  - `src.modules.account.roles.isUnrestrictedCaller` (L16-L19) - Class
  - `src.modules.account.roles.isUnrestrictedCaller.then() callback` (L19-L19) - Function
- `src/modules/account/services/caller.ts`
  - `src.modules.account.services.caller.recordAccountAudit` (L49-L60) - Class
  - `src.modules.account.services.caller.recordAccountAudit.then() callback` (L54-L60) - Function
- `src/modules/account/services/deletion-sign-in.ts`
  - `src.modules.account.services.deletion-sign-in.buildDeletionPending` (L34-L46) - Class
  - `src.modules.account.services.deletion-sign-in.buildDeletionPending.then() callback` (L39-L45) - Function
  - `src.modules.account.services.deletion-sign-in.RestoredSignIn` (L49-L52) - Interface
- `src/modules/account/services/logout.ts`
  - `src.modules.account.services.logout.SessionRevocation` (L25-L30) - Interface
  - `src.modules.account.services.logout.isOwnFamily` (L36-L48) - Class
  - `src.modules.account.services.logout.isOwnFamily.then() callback` (L45-L46) - Function
  - `src.modules.account.services.logout.sessionRevoke` (L59-L75) - Class
  - `src.modules.account.services.logout.sessionRevoke.then() callback` (L66-L74) - Function
  - `src.modules.account.services.logout.sessionRevoke.then() callback.then() callback` (L67-L74) - Function
- `src/modules/account/services/password-reset.ts`
  - `src.modules.account.services.password-reset.afterReset` (L54-L104) - Class
  - `src.modules.account.services.password-reset.afterReset.catch() callback` (L69-L79) - Function
- `src/modules/account/services/sessions.ts`
  - `src.modules.account.services.sessions.sessionGet` (L38-L43) - Class
  - `src.modules.account.services.sessions.sessionGet.then() callback` (L43-L43) - Function
  - `src.modules.account.services.sessions.sessionGet.then() callback.rows.find() callback` (L43-L43) - Function
- `src/modules/account/session/account-view.ts`
  - `src.modules.account.session.account-view.accountViewOf` (L184-L197) - Class
  - `src.modules.account.session.account-view.accountViewOf.accountViews.map() callback` (L188-L188) - Function
  - `src.modules.account.session.account-view.accountViewOf.then() callback` (L188-L197) - Function
  - `src.modules.account.session.account-view.withAccountView` (L219-L231) - Class
  - `src.modules.account.session.account-view.withAccountView.then() callback` (L227-L230) - Function
  - `src.modules.account.session.account-view.withAccountView.then() callback.then() callback` (L229-L229) - Function
- `src/modules/account/session/login-observability.ts`
  - `src.modules.account.session.login-observability.recordLoginSuccess` (L55-L86) - Class
  - `src.modules.account.session.login-observability.recordLoginSuccess.then() callback` (L63-L86) - Function

### Application Composition Root & Security Middleware Chain
The composition root that assembles the Express application and installs the cross-cutting security middleware chain in a strict, order-sensitive sequence: trust proxy → rate limiter → body parsers → CORS → security headers. It defines APP_CONFIG_SLICES (the declarative config surface validated at every process boot), builds the security.txt response, composes RAW_BODY_PATHS from the module registry, exposes system routes (k8s health probes, OAuth fake, /config endpoint), and manages the worker process lifecycle (createWorker → boot/start/stop). It owns the RateLimitBudget type that drives per-route throttling and the probeFrom k8s probe wiring. This is the only layer that may import both src/infrastructure/ and src/modules/, making it the single binding point between infrastructure adapters and domain modules.

**Related Classes/Methods**:

- `src.app.config.APP_CONFIG_SLICES`:93-123
- `src.app.security-txt.buildSecurityTxt`:47-73
- `src.types.rate-limit-budget.RateLimitBudget`:22-89

**Source Files:**

- `k8s/probe.ts`
  - `k8s.probe.probeFrom.ended` (L66-L71) - Class
  - `k8s.probe.probeFrom.ended.then() callback` (L67-L70) - Function
- `src/app/config.ts`
  - `src.app.config.APP_CONFIG_SLICES` (L93-L123) - Class
  - `src.app.config.APP_CONFIG_SLICES.map() callback` (L123-L123) - Function
- `src/app/security-txt.ts`
  - `src.app.security-txt.SecurityTxtSettings` (L13-L22) - Interface
  - `src.app.security-txt.buildSecurityTxt` (L47-L73) - Class
  - `src.app.security-txt.buildSecurityTxt.filter() callback` (L70-L70) - Function
- `src/app/security.ts`
  - `src.app.security.RAW_BODY_PATHS.enabledModules.flatMap() callback` (L38-L41) - Function
  - `src.app.security.RAW_BODY_PATHS` (L38-L42) - Class
  - `src.app.security.RAW_BODY_PATHS.enabledModules.flatMap() callback.map() callback` (L39-L40) - Function
  - `src.app.security.installSecurity.origin` (L163-L182) - Method
  - `src.app.security.app.use() callback` (L307-L310) - Function
- `src/app/system-routes.ts`
  - `src.app.system-routes.router.get('/') callback` (L21-L23) - Function
  - `src.app.system-routes.router.get('/livez') callback` (L32-L34) - Function
  - `src.app.system-routes.router.get('/.well-known/security.txt') callback` (L51-L59) - Function
- `src/app/worker-process.ts`
  - `src.app.worker-process.stop` (L104-L110) - Class
  - `src.app.worker-process.stop.createStop() callback` (L105-L105) - Function
- `src/infrastructure/http/middlewares/rate-limit.ts`
  - `src.infrastructure.http.middlewares.rate-limit.refuseRateLimited` (L173-L207) - Class
  - `src.infrastructure.http.middlewares.rate-limit.refuseRateLimited.<function>` (L178-L207) - Function
  - `src.infrastructure.http.middlewares.rate-limit.buildRateLimiter` (L247-L280) - Class
  - `src.infrastructure.http.middlewares.rate-limit.buildRateLimiter.<function>` (L275-L279) - Function
  - `src.infrastructure.http.middlewares.rate-limit.buildRateLimiter.<function>.limiter() callback` (L276-L279) - Function
  - `src.infrastructure.http.middlewares.rate-limit.GLOBAL_RATE_LIMIT_BUDGET` (L470-L486) - Class
  - `src.infrastructure.http.middlewares.rate-limit.GLOBAL_RATE_LIMIT_BUDGET.requestWasSuccessful` (L479-L479) - Method
  - `src.infrastructure.http.middlewares.rate-limit.GLOBAL_RATE_LIMIT_BUDGET.skip` (L484-L485) - Method
  - `src.infrastructure.http.middlewares.rate-limit.API_KEY_RATE_LIMIT_BUDGET` (L497-L505) - Class
  - `src.infrastructure.http.middlewares.rate-limit.API_KEY_RATE_LIMIT_BUDGET.keyGenerator` (L504-L504) - Method
- `src/modules/access/repository.ts`
  - `src.modules.access.repository.tenantRepository` (L15-L38) - Class
  - `src.modules.access.repository.tenantRepository.upsertBySlug` (L20-L37) - Method
- `src/modules/access/services/grants.ts`
  - `src.modules.access.services.grants.grantableRoles` (L150-L153) - Class
  - `src.modules.access.services.grants.grantableRoles.PRESET_ROLES.filter() callback` (L152-L152) - Function
  - `src.modules.access.services.grants.grantableRoles.map() callback` (L153-L153) - Function
- `src/modules/access/services/memberships.ts`
  - `src.modules.access.services.memberships.attempt.then() callback` (L70-L70) - Function
  - `src.modules.access.services.memberships.membersHolding.roles` (L256-L261) - Class
  - `src.modules.access.services.memberships.membersHolding.roles.PRESET_ROLES.filter() callback` (L257-L260) - Function
  - `src.modules.access.services.memberships.membersHolding.roles.PRESET_ROLES.filter() callback.role.sets.some() callback` (L260-L260) - Function
  - `src.modules.access.services.memberships.membersHolding.roles.map() callback` (L261-L261) - Function
- `src/modules/account/mail-budget.ts`
  - `src.modules.account.mail-budget.mailRecipientLimiter` (L84-L98) - Class
  - `src.modules.account.mail-budget.mailRecipientLimiter.then() callback` (L91-L97) - Function
- `src/modules/account/rate-limits.ts`
  - `src.modules.account.rate-limits.CREDENTIAL_IDENTITY_BUDGET` (L64-L72) - Class
  - `src.modules.account.rate-limits.CREDENTIAL_IDENTITY_BUDGET.skip` (L71-L71) - Method
  - `src.modules.account.rate-limits.CREDENTIAL_DEVICE_BUDGET` (L94-L99) - Class
  - `src.modules.account.rate-limits.CREDENTIAL_DEVICE_BUDGET.skip` (L98-L98) - Method
- `src/modules/account/session/account-view.ts`
  - `src.modules.account.session.account-view.modelVersion` (L46-L46) - Class
  - `src.modules.account.session.account-view.modelVersion.PERMISSION_RULES.map() callback` (L46-L46) - Function
  - `src.modules.account.session.account-view.'@kernel/registry'.AppModule` (L147-L159) - Interface
- `src/modules/account/session/device-cookie.ts`
  - `src.modules.account.session.device-cookie.holdsDeviceCookie` (L78-L85) - Class
  - `src.modules.account.session.device-cookie.holdsDeviceCookie.some() callback` (L83-L83) - Function
- `src/modules/account/session/listing.ts`
  - `src.modules.account.session.listing.listSessions.then() callback.rows` (L74-L80) - Class
  - `src.modules.account.session.listing.listSessions.then() callback.rows.allRows.filter() callback` (L75-L79) - Function
  - `src.modules.account.session.listing.listSessions.then() callback.current` (L82-L84) - Class
  - `src.modules.account.session.listing.listSessions.then() callback.current.map() callback` (L83-L83) - Function
  - `src.modules.account.session.listing.listSessions.then() callback.current.rows.filter() callback` (L83-L83) - Function
- `src/modules/account/session/mint-guard.ts`
  - `src.modules.account.session.mint-guard.StaleProofError` (L49-L55) - Class
  - `src.modules.account.session.mint-guard.StaleProofError.constructor` (L51-L54) - Constructor
- `src/modules/antibot/controllers/get-antibot-challenge.ts`
  - `src.modules.antibot.controllers.get-antibot-challenge.getAntibotChallenge` (L20-L38) - Class
  - `src.modules.antibot.controllers.get-antibot-challenge.then() callback` (L22-L22) - Function
  - `src.modules.antibot.controllers.get-antibot-challenge.getAntibotChallenge.then() callback` (L23-L37) - Function
  - `src.modules.antibot.controllers.get-antibot-challenge.getAntibotChallenge.then() callback.then() callback` (L36-L36) - Function
- `src/modules/payments/rate-limits.ts`
  - `src.modules.payments.rate-limits.CONFIRM_DECLINE_BUDGET` (L79-L85) - Class
  - `src.modules.payments.rate-limits.CONFIRM_DECLINE_BUDGET.requestWasSuccessful` (L83-L83) - Method
  - `src.modules.payments.rate-limits.CONFIRM_DECLINE_BLOCK_BUDGET` (L121-L128) - Class
  - `src.modules.payments.rate-limits.CONFIRM_DECLINE_BLOCK_BUDGET.requestWasSuccessful` (L126-L126) - Method
- `src/modules/shop-tasks/controllers/get-shop-work-summary.ts`
  - `src.modules.shop-tasks.controllers.get-shop-work-summary.getShopWorkSummary` (L14-L18) - Class
  - `src.modules.shop-tasks.controllers.get-shop-work-summary.getShopWorkSummary.then() callback` (L17-L17) - Function
- `src/modules/shop-tasks/module.ts`
  - `src.modules.shop-tasks.module.onRegistered` (L60-L65) - Class
  - `src.modules.shop-tasks.module.onRegistered.registerOutcomeUnknownSink() callback` (L61-L64) - Function
- `src/modules/shop-tasks/services/outcome-unknown.ts`
  - `src.modules.shop-tasks.services.outcome-unknown.productNamed` (L61-L65) - Class
  - `src.modules.shop-tasks.services.outcome-unknown.productNamed.then() callback` (L62-L65) - Function
- `src/modules/shop-tasks/services/work-summary.ts`
  - `src.modules.shop-tasks.services.work-summary.workSummary` (L89-L95) - Class
  - `src.modules.shop-tasks.services.work-summary.workSummary.BADGES.filter() callback` (L91-L91) - Function
  - `src.modules.shop-tasks.services.work-summary.workSummary.map() callback` (L91-L92) - Function
  - `src.modules.shop-tasks.services.work-summary.workSummary.map() callback.then() callback` (L92-L92) - Function
  - `src.modules.shop-tasks.services.work-summary.workSummary.then() callback` (L95-L95) - Function
- `src/modules/sitemap/service.ts`
  - `src.modules.sitemap.service.sitemapService.listFiles.named` (L101-L103) - Class
  - `src.modules.sitemap.service.sitemapService.listFiles.named.toSorted() callback` (L102-L102) - Function
  - `src.modules.sitemap.service.sitemapService.listFiles.totals` (L104-L104) - Class
  - `src.modules.sitemap.service.sitemapService.listFiles.totals.named.map() callback` (L104-L104) - Function
  - `src.modules.sitemap.service.sitemapService.listFiles.named.flatMap() callback` (L105-L109) - Function
  - `src.modules.sitemap.service.sitemapService.listFiles.named.flatMap() callback.Array.from() callback` (L108-L108) - Function
- `src/types/rate-limit-budget.ts`
  - `src.types.rate-limit-budget.RateLimitBudget` (L22-L89) - Interface
