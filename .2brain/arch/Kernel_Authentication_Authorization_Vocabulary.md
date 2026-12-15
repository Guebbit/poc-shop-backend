---
tags:
  - 2brain
  - 2brain/arch
  - project/target-repo
type: architecture
component: Kernel_Authentication_Authorization_Vocabulary
---

```mermaid
graph LR
    Credential_Lifecycle_Endpoints_Reactive_Session_Watch["Credential Lifecycle Endpoints & Reactive Session Watch"]
    Kernel_Security_Contract_Permission_Model["Kernel Security Contract & Permission Model"]
    JWT_Session_Strategy_Caller_Context_Types["JWT Session Strategy & Caller Context Types"]
    Credential_Lifecycle_Endpoints_Reactive_Session_Watch -- "Consumes the kernel's resolver entry points and permission vocabulary to authorize every request and SSE stream" --> Kernel_Security_Contract_Permission_Model
    Credential_Lifecycle_Endpoints_Reactive_Session_Watch -- "Drives credential mutation operations (refresh, logout, reauth) through the JWT strategy's mint/retire API" --> JWT_Session_Strategy_Caller_Context_Types
    Kernel_Security_Contract_Permission_Model -- "calls" --> Credential_Lifecycle_Endpoints_Reactive_Session_Watch
    Kernel_Security_Contract_Permission_Model -- "Dispatches all session-credential operations to the registered resolver at runtime" --> JWT_Session_Strategy_Caller_Context_Types
    JWT_Session_Strategy_Caller_Context_Types -- "Provides the reactive recheck closure and cookie-binding that SSE streams and controllers consume" --> Credential_Lifecycle_Endpoints_Reactive_Session_Watch
    JWT_Session_Strategy_Caller_Context_Types -- "Registers itself as the AuthResolver at boot and imports the kernel's type vocabulary" --> Kernel_Security_Contract_Permission_Model
```

## Details

The kernel's shared security vocabulary: the AuthResolver / CredentialResolver pair that resolves bearer tokens and session cookies into a ResolvedCredential, the resolveBearer / resolveCookie / resolveCredential entry points, the StreamWatch / watchCookie helpers for reactive credential tracking, and the permission model (AudienceRole, DeclaredRule, PRESET_ROLES, ability declarations). Every module controller calls into this vocabulary to authenticate the caller and authorize the action. It also includes the rate-limit budget generation script (generate-rate-limit-budgets) that derives per-route budgets from the declared rules, and the token-refresh / email-change endpoints that exercise the credential lifecycle. This is the security contract between the composition root and all domain modules.

### Credential Lifecycle Endpoints & Reactive Session Watch
The runtime surface that exercises the credential lifecycle: the account module's controllers for token refresh (getRefreshToken), logout (postLogout), reauth method send (postReauthMethodSend), email-change resend (postPendingEmailResend), and verify-request (postVerifyRequest). It also contains the StreamWatch interface and watchCookie helper that let SSE streams re-check the caller's identity across credential rotations without dropping the connection, the cookieGuard/cookieSessionGuard middleware in kernel/middlewares/authorizations.ts that enforces the resolver's verdict on every request, and the permission-lookup helpers (byRoleName, holdsEveryDeclaredRule, setsByName) that the guards and controllers use to authorize the action. This is the 'what happens at the edge' layer: the guards that call into the kernel contract, the endpoints that mutate the credential, and the reactive watch that keeps long-lived streams honest.

**Related Classes/Methods**:

- `src.kernel.authentication.StreamWatch`:23-31
- `src.kernel.authentication.watchCookie`:142-143
- `src.kernel.middlewares.authorizations.cookieGuard.cookieSessionGuard`:865-903
- `src.modules.account.controllers.get-refresh-token.getRefreshToken`:28-83
- `src.kernel.permissions.holdsEveryDeclaredRule`:695-706

**Source Files:**

- `src/kernel/authentication.ts`
  - `src.kernel.authentication.StreamWatch` (L23-L31) - Interface
  - `src.kernel.authentication.watchCookie` (L142-L143) - Class
  - `src.kernel.authentication.watchCookie.then() callback` (L143-L143) - Function
- `src/kernel/middlewares/authorizations.ts`
  - `src.kernel.middlewares.authorizations.cookieGuard.cookieSessionGuard` (L865-L903) - Function
  - `src.kernel.middlewares.authorizations.requireFreshAuth.<function>.hasRequiredMethods.every() callback` (L1062-L1063) - Function
  - `src.kernel.middlewares.authorizations.requireFreshAuth.<function>.hasRequiredMethods` (L1062-L1064) - Class
- `src/kernel/permissions.ts`
  - `src.kernel.permissions.setsByName` (L329-L329) - Class
  - `src.kernel.permissions.setsByName.PERMISSION_SETS.map() callback` (L329-L329) - Function
  - `src.kernel.permissions.byRoleName` (L448-L448) - Class
  - `src.kernel.permissions.byRoleName.PRESET_ROLES.map() callback` (L448-L448) - Function
  - `src.kernel.permissions.holdsEveryDeclaredRule` (L695-L706) - Class
  - `src.kernel.permissions.holdsEveryDeclaredRule.declared.every() callback` (L705-L705) - Function
- `src/modules/account/controllers/get-refresh-token.ts`
  - `src.modules.account.controllers.get-refresh-token.getRefreshToken` (L28-L83) - Class
  - `src.modules.account.controllers.get-refresh-token.getRefreshToken.then() callback` (L41-L56) - Function
  - `src.modules.account.controllers.get-refresh-token.getRefreshToken.then() callback.then() callback` (L42-L56) - Function
  - `src.modules.account.controllers.get-refresh-token.getRefreshToken.catch() callback` (L63-L81) - Function
- `src/modules/account/controllers/post-email-change-resend.ts`
  - `src.modules.account.controllers.post-email-change-resend.postPendingEmailResend` (L18-L29) - Class
  - `src.modules.account.controllers.post-email-change-resend.postPendingEmailResend.then() callback` (L24-L27) - Function
- `src/modules/account/controllers/post-logout.ts`
  - `src.modules.account.controllers.post-logout.postLogout` (L20-L31) - Class
  - `src.modules.account.controllers.post-logout.postLogout.then() callback` (L25-L29) - Function
- `src/modules/account/controllers/post-reauth-method-send.ts`
  - `src.modules.account.controllers.post-reauth-method-send.postReauthMethodSend` (L20-L33) - Class
  - `src.modules.account.controllers.post-reauth-method-send.postReauthMethodSend.then() callback` (L28-L31) - Function
- `src/modules/account/controllers/post-verify-request.ts`
  - `src.modules.account.controllers.post-verify-request.postVerifyRequest` (L18-L29) - Class
  - `src.modules.account.controllers.post-verify-request.postVerifyRequest.then() callback` (L24-L27) - Function
- `src/modules/account/services/refresh.ts`
  - `src.modules.account.services.refresh.MissingRefreshTokenError` (L22-L28) - Class
  - `src.modules.account.services.refresh.MissingRefreshTokenError.constructor` (L24-L27) - Constructor
  - `src.modules.account.services.refresh.refreshAccessToken` (L48-L89) - Class
  - `src.modules.account.services.refresh.refreshAccessToken.then() callback` (L56-L62) - Function
  - `src.modules.account.services.refresh.refreshAccessToken.catch() callback` (L63-L89) - Function
- `src/modules/account/services/two-factor-enrollment.ts`
  - `src.modules.account.services.two-factor-enrollment.entryFor.existing` (L67-L67) - Class
  - `src.modules.account.services.two-factor-enrollment.entryFor.existing.user.twoFactorMethods.find() callback` (L67-L67) - Function
- `src/modules/account/session/account-view.ts`
  - `src.modules.account.session.account-view.abilitiesOfUser` (L205-L209) - Class
  - `src.modules.account.session.account-view.abilitiesOfUser.then() callback` (L207-L208) - Function
- `src/modules/account/session/activity.ts`
  - `src.modules.account.session.activity.recordActivity` (L16-L20) - Class
  - `src.modules.account.session.activity.recordActivity.catch() callback` (L17-L20) - Function
- `src/modules/account/session/auth-context.ts`
  - `src.modules.account.session.auth-context.SessionProof` (L16-L21) - Interface
  - `src.modules.account.session.auth-context.resolveProof` (L36-L82) - Class
  - `src.modules.account.session.auth-context.resolveProof.then() callback` (L40-L82) - Function
  - `src.modules.account.session.auth-context.resolveProof.then() callback.then() callback` (L43-L81) - Function
- `src/modules/account/session/cookie-strategy.ts`
  - `src.modules.account.session.cookie-strategy.findLiveRow` (L200-L210) - Class
  - `src.modules.account.session.cookie-strategy.findLiveRow.then() callback` (L205-L209) - Function
  - `src.modules.account.session.cookie-strategy.resolveSession` (L230-L281) - Class
  - `src.modules.account.session.cookie-strategy.resolveSession.then() callback` (L234-L281) - Function
  - `src.modules.account.session.cookie-strategy.resolveSession.then() callback.then() callback` (L239-L279) - Function
  - `src.modules.account.session.cookie-strategy.resolveSession.then() callback.then() callback.then() callback` (L262-L262) - Function
  - `src.modules.account.session.cookie-strategy.resolveSession.then() callback.then() callback.catch() callback` (L263-L265) - Function
  - `src.modules.account.session.cookie-strategy.watchSession` (L287-L306) - Class
  - `src.modules.account.session.cookie-strategy.watchSession.then() callback` (L288-L306) - Function
  - `src.modules.account.session.cookie-strategy.watchSession.then() callback.then() callback` (L292-L305) - Function
  - `src.modules.account.session.cookie-strategy.watchSession.then() callback.then() callback.ok.recheck` (L296-L303) - Method
  - `src.modules.account.session.cookie-strategy.watchSession.then() callback.then() callback.ok.recheck.resolveInLiveFamily('cookie') callback` (L301-L301) - Function
- `src/modules/account/session/family-liveness.ts`
  - `src.modules.account.session.family-liveness.resolveInLiveFamily` (L32-L77) - Class
  - `src.modules.account.session.family-liveness.resolveInLiveFamily.then() callback` (L44-L75) - Function
  - `src.modules.account.session.family-liveness.then() callback.then() callback` (L50-L50) - Function
  - `src.modules.account.session.family-liveness.resolveInLiveFamily.then() callback.then() callback` (L54-L54) - Function
  - `src.modules.account.session.family-liveness.resolveInLiveFamily.then() callback.catch() callback` (L63-L63) - Function
- `src/modules/account/session/jwt-strategy.ts`
  - `src.modules.account.session.jwt-strategy.<function>.then() callback` (L209-L210) - Function
  - `src.modules.account.session.jwt-strategy.resolveBearer` (L224-L241) - Class
  - `src.modules.account.session.jwt-strategy.resolveBearer.then() callback.resolveInLiveFamily('jwt') callback` (L234-L234) - Function
  - `src.modules.account.session.jwt-strategy.resolveBearer.then() callback` (L237-L240) - Function
  - `src.modules.account.session.jwt-strategy.watchRefreshCookie` (L248-L275) - Class
  - `src.modules.account.session.jwt-strategy.watchRefreshCookie.then() callback.then() callback` (L252-L269) - Function
  - `src.modules.account.session.jwt-strategy.watchRefreshCookie.then() callback.then() callback.ok.recheck` (L255-L267) - Method
  - `src.modules.account.session.jwt-strategy.watchRefreshCookie.then() callback.then() callback.ok.recheck.resolveInLiveFamily('jwt') callback` (L260-L264) - Function
  - `src.modules.account.session.jwt-strategy.watchRefreshCookie.then() callback` (L271-L274) - Function
- `src/modules/account/session/jwt.ts`
  - `src.modules.account.session.jwt.TokenData` (L47-L82) - Interface
  - `src.modules.account.session.jwt.RotatedSession` (L98-L103) - Interface
  - `src.modules.account.session.jwt.TokenRejection` (L146-L155) - Class
  - `src.modules.account.session.jwt.TokenRejection.constructor` (L148-L154) - Constructor
  - `src.modules.account.session.jwt.ringKeyLookup` (L205-L212) - Class
  - `src.modules.account.session.jwt.ringKeyLookup.<function>` (L207-L212) - Function
  - `src.modules.account.session.jwt.verifyAgainstRing` (L230-L245) - Class
  - `src.modules.account.session.jwt.verifyAgainstRing.then() callback` (L241-L245) - Function
  - `src.modules.account.session.jwt.verifyAccessToken` (L253-L258) - Class
  - `src.modules.account.session.jwt.verifyAccessToken.then() callback` (L254-L258) - Function
  - `src.modules.account.session.jwt.verifyRefreshWithRow` (L268-L287) - Class
  - `src.modules.account.session.jwt.verifyRefreshWithRow.then() callback` (L271-L286) - Function
  - `src.modules.account.session.jwt.verifyRefreshWithRow.then() callback.then() callback` (L272-L286) - Function
  - `src.modules.account.session.jwt.verifyRefreshWithRow.then() callback.then() callback.then() callback` (L281-L285) - Function
  - `src.modules.account.session.jwt.verifyRefreshToken` (L295-L296) - Class
  - `src.modules.account.session.jwt.verifyRefreshToken.then() callback` (L296-L296) - Function
  - `src.modules.account.session.jwt.then() callback.then() callback.then() callback` (L411-L411) - Function
  - `src.modules.account.session.jwt.TokenReuseError` (L490-L496) - Class
  - `src.modules.account.session.jwt.TokenReuseError.constructor` (L492-L495) - Constructor
  - `src.modules.account.session.jwt.storeSuccessor` (L508-L539) - Class
  - `src.modules.account.session.jwt.storeSuccessor.then() callback` (L532-L538) - Function
  - `src.modules.account.session.jwt.reissueRotated` (L552-L586) - Class
  - `src.modules.account.session.jwt.reissueRotated.then() callback` (L557-L586) - Function
  - `src.modules.account.session.jwt.reissueRotated.then() callback.then() callback` (L566-L585) - Function
  - `src.modules.account.session.jwt.reissueRotated.then() callback.then() callback.liveness` (L573-L579) - Class
  - `src.modules.account.session.jwt.reissueRotated.then() callback.then() callback.liveness.resolveInLiveFamily('jwt') callback` (L577-L577) - Function
  - `src.modules.account.session.jwt.reissueRotated.then() callback.then() callback.then() callback` (L582-L583) - Function
  - `src.modules.account.session.jwt.resolveLostRotation` (L600-L641) - Class
  - `src.modules.account.session.jwt.resolveLostRotation.then() callback` (L605-L641) - Function
  - `src.modules.account.session.jwt.resolveLostRotation.then() callback.then() callback` (L638-L640) - Function
  - `src.modules.account.session.jwt.rotateRefreshToken` (L656-L673) - Class
  - `src.modules.account.session.jwt.rotateRefreshToken.then() callback` (L658-L673) - Function
  - `src.modules.account.session.jwt.rotateRefreshToken.then() callback.then() callback` (L668-L671) - Function
- `src/modules/account/session/key-ring.ts`
  - `src.modules.account.session.key-ring.keyForId` (L32-L33) - Class
  - `src.modules.account.session.key-ring.keyForId.ring.find() callback` (L33-L33) - Function

### Kernel Security Contract & Permission Model
The formal, module-agnostic security vocabulary that every domain module depends on. It declares the two resolver ports (AuthResolver for session credentials, CredentialResolver for sk_… machine keys), the registration functions that install them at boot, the four entry points (resolveBearer, resolveCookie, resolveCredential, watchCookie) that controllers call, the ResolvedCredential shape, the token-prefix dispatch constants (SESSION_TOKEN_PREFIX, API_KEY_TOKEN_PREFIX), and the complete permission model: DeclaredRule, PermissionRule, PermissionSet, AudienceRole, PRESET_ROLES, AUDIENCE_ROLES, IMPLIED_ACTIONS, permissionModelVersion, findRole, audienceOf, plus buildAbility in ability.ts that compiles a caller's rules into a CASL MongoAbility. It also includes the module registry (registry.ts) that wires resolvers into the running app, and the generate-rate-limit-budgets script that derives per-route budgets from the declared rules. This is the single source of truth for 'who can do what' and the security contract between the composition root and all domain modules.

**Related Classes/Methods**:

- `src.kernel.authentication.AuthResolver`:38-61
- `src.kernel.authentication.resolveBearer`:132-136
- `src.kernel.permissions.PRESET_ROLES`:396-399
- `scripts.docs.generate-rate-limit-budgets.rows`:37-42

**Source Files:**

- `scripts/docs/generate-rate-limit-budgets.ts`
  - `scripts.docs.generate-rate-limit-budgets.rows` (L37-L42) - Class
  - `scripts.docs.generate-rate-limit-budgets.rows.enabledModules.flatMap() callback` (L38-L39) - Function
  - `scripts.docs.generate-rate-limit-budgets.rows.enabledModules.flatMap() callback.map() callback` (L39-L39) - Function
  - `scripts.docs.generate-rate-limit-budgets.rows.INFRASTRUCTURE_RATE_LIMITS.map() callback` (L41-L41) - Function
- `src/kernel/ability.ts`
  - `src.kernel.ability.holdsSet.set` (L193-L193) - Class
  - `src.kernel.ability.holdsSet.set.PERMISSION_SETS.find() callback` (L193-L193) - Function
  - `src.kernel.ability.holdsSet.set.rules.every() callback` (L198-L201) - Function
- `src/kernel/authentication.ts`
  - `src.kernel.authentication.AuthResolver` (L38-L61) - Interface
  - `src.kernel.authentication.ResolvedCredential` (L83-L86) - Interface
  - `src.kernel.authentication.CredentialResolver` (L89-L91) - Interface
  - `src.kernel.authentication.resolveBearer` (L132-L136) - Class
  - `src.kernel.authentication.resolveBearer.then() callback` (L136-L136) - Function
  - `src.kernel.authentication.resolveCookie` (L146-L150) - Class
  - `src.kernel.authentication.resolveCookie.then() callback` (L150-L150) - Function
  - `src.kernel.authentication.resolveCredential` (L171-L174) - Class
  - `src.kernel.authentication.resolveCredential.then() callback` (L173-L173) - Function
- `src/kernel/middlewares/authorizations.ts`
  - `src.kernel.middlewares.authorizations.continueWithSession` (L237-L259) - Class
  - `src.kernel.middlewares.authorizations.continueWithSession.resolution.then() callback` (L246-L257) - Function
  - `src.kernel.middlewares.authorizations.takesNoSignIn.operation` (L274-L276) - Class
  - `src.kernel.middlewares.authorizations.takesNoSignIn.operation.OPERATION_ROUTES.find() callback` (L275-L275) - Function
  - `src.kernel.middlewares.authorizations.continueWithCookie.resolveFromCookie` (L330-L344) - Class
  - `src.kernel.middlewares.authorizations.continueWithCookie.resolveFromCookie.continueWithSession('cookie') callback` (L340-L342) - Function
  - `src.kernel.middlewares.authorizations.getAuth` (L393-L449) - Class
  - `src.kernel.middlewares.authorizations.getAuth.then() callback` (L427-L436) - Function
  - `src.kernel.middlewares.authorizations.getAuth.continueWithSession('bearer') callback` (L447-L447) - Function
- `src/kernel/permissions.ts`
  - `src.kernel.permissions.PermissionRule` (L90-L133) - Interface
  - `src.kernel.permissions.PermissionSet` (L154-L160) - Interface
  - `src.kernel.permissions.PresetRole` (L172-L186) - Interface
  - `src.kernel.permissions.AudienceRole` (L210-L216) - Interface
  - `src.kernel.permissions.keysDocumentSchema` (L231-L254) - Class
  - `src.kernel.permissions.keysDocumentSchema.superRefine() callback` (L243-L254) - Function
  - `src.kernel.permissions.rolesDocumentSchema.audience.AUDIENCE_NAMES.map() callback` (L262-L262) - Function
  - `src.kernel.permissions.DeclaredRule` (L301-L304) - Interface
  - `src.kernel.permissions.byId` (L317-L317) - Class
  - `src.kernel.permissions.byId.PERMISSION_RULES.map() callback` (L317-L317) - Function
  - `src.kernel.permissions.undeclared` (L332-L332) - Class
  - `src.kernel.permissions.undeclared.set.rules.filter() callback` (L332-L332) - Function
  - `src.kernel.permissions.expandSets` (L357-L371) - Class
  - `src.kernel.permissions.expandSets.names.flatMap() callback` (L359-L369) - Function
  - `src.kernel.permissions.PRESET_ROLES` (L396-L399) - Class
  - `src.kernel.permissions.PRESET_ROLES.rolesDocument.roles.map() callback` (L396-L399) - Function
  - `src.kernel.permissions.declaredRulesOfScope` (L678-L686) - Class
  - `src.kernel.permissions.declaredRulesOfScope.AUTHORIZATION_SCOPES.map() callback` (L679-L685) - Function
  - `src.kernel.permissions.declaredRulesOfScope.AUTHORIZATION_SCOPES.map() callback.PERMISSION_RULES.filter() callback` (L682-L683) - Function
  - `src.kernel.permissions.declaredRulesOfScope.AUTHORIZATION_SCOPES.map() callback.map() callback` (L684-L684) - Function
- `src/kernel/registry.ts`
  - `src.kernel.registry.resolveSitemapSources` (L738-L758) - Class
  - `src.kernel.registry.resolveSitemapSources.appModules.flatMap() callback` (L746-L755) - Function
  - `src.kernel.registry.resolveSitemapSources.appModules.flatMap() callback.map() callback` (L748-L754) - Function
  - `src.kernel.registry.resolveRateLimits` (L885-L886) - Class
  - `src.kernel.registry.resolveRateLimits.appModules.flatMap() callback` (L886-L886) - Function
- `src/modules/account/session/cookie-strategy.ts`
  - `src.modules.account.session.cookie-strategy.rememberOf` (L51-L52) - Class
  - `src.modules.account.session.cookie-strategy.rememberOf.find() callback` (L52-L52) - Function
  - `src.modules.account.session.cookie-strategy.storeSession` (L66-L93) - Class
  - `src.modules.account.session.cookie-strategy.storeSession.then() callback` (L92-L92) - Function
  - `src.modules.account.session.cookie-strategy.snapshotOf` (L134-L149) - Class
  - `src.modules.account.session.cookie-strategy.snapshotOf.then() callback` (L137-L146) - Function
  - `src.modules.account.session.cookie-strategy.replaceSession` (L155-L172) - Class
  - `src.modules.account.session.cookie-strategy.replaceSession.then() callback` (L164-L170) - Function
  - `src.modules.account.session.cookie-strategy.replaceSession.then() callback.then() callback` (L166-L166) - Function
  - `src.modules.account.session.cookie-strategy.replaceSession.then() callback.catch() callback` (L167-L170) - Function
  - `src.modules.account.session.cookie-strategy.retirePresentedSession` (L179-L188) - Class
  - `src.modules.account.session.cookie-strategy.retirePresentedSession.then() callback` (L184-L184) - Function
  - `src.modules.account.session.cookie-strategy.retirePresentedSession.catch() callback` (L185-L187) - Function
  - `src.modules.account.session.cookie-strategy.cookieStrategy` (L309-L364) - Class
  - `src.modules.account.session.cookie-strategy.cookieStrategy.issue` (L314-L328) - Method
  - `src.modules.account.session.cookie-strategy.cookieStrategy.issue.then() callback` (L316-L327) - Function
  - `src.modules.account.session.cookie-strategy.cookieStrategy.issue.then() callback.then() callback` (L322-L325) - Function
  - `src.modules.account.session.cookie-strategy.cookieStrategy.issue.then() callback.then() callback.then() callback` (L323-L324) - Function
  - `src.modules.account.session.cookie-strategy.cookieStrategy.reissue` (L332-L338) - Method
  - `src.modules.account.session.cookie-strategy.cookieStrategy.reissue.then() callback` (L334-L337) - Function
  - `src.modules.account.session.cookie-strategy.cookieStrategy.reissue.then() callback.then() callback` (L335-L336) - Function
  - `src.modules.account.session.cookie-strategy.cookieStrategy.remint` (L340-L355) - Method
  - `src.modules.account.session.cookie-strategy.cookieStrategy.remint.then() callback` (L342-L346) - Function
  - `src.modules.account.session.cookie-strategy.cookieStrategy.remint.then() callback.then() callback` (L343-L345) - Function
  - `src.modules.account.session.cookie-strategy.cookieStrategy.remint.catch() callback` (L348-L355) - Function
- `src/modules/account/session/resolver.ts`
  - `src.modules.account.session.resolver.accountAuthResolver` (L24-L32) - Class
  - `src.modules.account.session.resolver.accountAuthResolver.fromBearer` (L25-L25) - Method
  - `src.modules.account.session.resolver.accountAuthResolver.fromCookie` (L26-L26) - Method
  - `src.modules.account.session.resolver.accountAuthResolver.watchCookie` (L27-L27) - Method
  - `src.modules.account.session.resolver.accountAuthResolver.cookieAuthenticates` (L28-L28) - Method
  - `src.modules.account.session.resolver.accountAuthResolver.clearDeadCookie` (L29-L31) - Method
- `src/modules/account/session/strategy.ts`
  - `src.modules.account.session.strategy.IssueOptions` (L44-L57) - Interface
  - `src.modules.account.session.strategy.SessionSnapshot` (L64-L70) - Interface
  - `src.modules.account.session.strategy.IssuedSession` (L73-L78) - Interface
  - `src.modules.account.session.strategy.ReissueOptions` (L81-L85) - Interface
  - `src.modules.account.session.strategy.SessionStrategy` (L88-L154) - Interface
  - `src.modules.account.session.strategy.SessionStrategy.issue` (L100-L105) - Method
  - `src.modules.account.session.strategy.SessionStrategy.snapshot` (L108-L108) - Method
  - `src.modules.account.session.strategy.SessionStrategy.reissue` (L111-L116) - Method
  - `src.modules.account.session.strategy.SessionStrategy.remint` (L124-L129) - Method
  - `src.modules.account.session.strategy.SessionStrategy.resolveBearer` (L132-L135) - Method
  - `src.modules.account.session.strategy.SessionStrategy.resolveCookie` (L138-L141) - Method
  - `src.modules.account.session.strategy.SessionStrategy.watchCookie` (L147-L147) - Method
  - `src.modules.account.session.strategy.SessionStrategy.credentialOf` (L150-L150) - Method
  - `src.modules.account.session.strategy.SessionStrategy.list` (L153-L153) - Method

### JWT Session Strategy & Caller Context Types
The concrete JWT-mode implementation of the kernel's AuthResolver port, plus the shared caller-context type vocabulary that both session strategies produce. It includes jwtStrategy (the SessionStrategy implementation), mintSession (issues a signed access token + refresh token), resolveWith (verifies a presented JWT and returns the AuthContext), retirePresentedSession and retireRefreshToken (invalidate on logout/rotation), device-cookie.ts (binds the JWT to a device cookie), jwt.ts (sign/verify primitives), listing.ts (enumerates active sessions), mint-guard.ts (step-up / second-factor assertions before minting), and outcome-unknown.ts (the 'we don't know if the token was used' outcome for idempotent retirement). It also defines the AuthContext, CallerContext, PlatformCaller, TenantCaller, TenantCallerContext, ResolveOptions, and SessionClock types in src/types/auth-context.ts that every resolver and ability builder reads. This is the 'how a JWT session is minted, resolved, and retired' layer, sitting directly on top of the kernel contract.

**Related Classes/Methods**:

- `src.modules.account.session.jwt-strategy.jwtStrategy`:287-355
- `src.modules.account.session.jwt-strategy.mintSession`:50-70
- `src.modules.account.session.jwt-strategy.resolveWith`:205-218

**Source Files:**

- `src/modules/account/session/cookie-strategy.ts`
  - `src.modules.account.session.cookie-strategy.cookieStrategy.list` (L363-L363) - Method
- `src/modules/account/session/device-cookie.ts`
  - `src.modules.account.session.device-cookie.rememberDevice.tokens.filter() callback` (L113-L113) - Function
  - `src.modules.account.session.device-cookie.rememberDevice.tokens` (L113-L116) - Class
- `src/modules/account/session/jwt-strategy.ts`
  - `src.modules.account.session.jwt-strategy.mintSession` (L50-L70) - Class
  - `src.modules.account.session.jwt-strategy.mintSession.then() callback` (L63-L70) - Function
  - `src.modules.account.session.jwt-strategy.mintSession.then() callback.then() callback` (L66-L69) - Function
  - `src.modules.account.session.jwt-strategy.retireRefreshToken` (L92-L100) - Class
  - `src.modules.account.session.jwt-strategy.retireRefreshToken.then() callback` (L96-L96) - Function
  - `src.modules.account.session.jwt-strategy.retireRefreshToken.catch() callback` (L97-L99) - Function
  - `src.modules.account.session.jwt-strategy.retireRestOfFamily` (L106-L116) - Class
  - `src.modules.account.session.jwt-strategy.retireRestOfFamily.then() callback` (L113-L113) - Function
  - `src.modules.account.session.jwt-strategy.retireRestOfFamily.catch() callback` (L114-L116) - Function
  - `src.modules.account.session.jwt-strategy.retirePresentedSession` (L124-L135) - Class
  - `src.modules.account.session.jwt-strategy.retirePresentedSession.then() callback` (L128-L128) - Function
  - `src.modules.account.session.jwt-strategy.retirePresentedSession.catch() callback` (L129-L134) - Function
  - `src.modules.account.session.jwt-strategy.snapshotOf` (L142-L159) - Class
  - `src.modules.account.session.jwt-strategy.snapshotOf.then() callback` (L148-L157) - Function
  - `src.modules.account.session.jwt-strategy.snapshotOf.then() callback.then() callback` (L149-L157) - Function
  - `src.modules.account.session.jwt-strategy.sessionRowOf` (L173-L198) - Class
  - `src.modules.account.session.jwt-strategy.sessionRowOf.then() callback` (L187-L190) - Function
  - `src.modules.account.session.jwt-strategy.sessionRowOf.catch() callback` (L193-L196) - Function
  - `src.modules.account.session.jwt-strategy.resolveWith` (L205-L218) - Class
  - `src.modules.account.session.jwt-strategy.resolveWith.<function>` (L207-L218) - Function
  - `src.modules.account.session.jwt-strategy.resolveWith.<function>.then() callback` (L214-L217) - Function
  - `src.modules.account.session.jwt-strategy.unlessOtherMode` (L281-L284) - Class
  - `src.modules.account.session.jwt-strategy.unlessOtherMode.<function>` (L283-L284) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy` (L287-L355) - Class
  - `src.modules.account.session.jwt-strategy.jwtStrategy.issue` (L295-L300) - Method
  - `src.modules.account.session.jwt-strategy.jwtStrategy.issue.mintSession() callback` (L296-L297) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy.issue.then() callback` (L298-L299) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy.issue.then() callback.then() callback` (L299-L299) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy.snapshot` (L302-L302) - Method
  - `src.modules.account.session.jwt-strategy.jwtStrategy.reissue` (L304-L325) - Method
  - `src.modules.account.session.jwt-strategy.jwtStrategy.reissue.ready.then() callback` (L309-L323) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy.reissue.ready.then() callback.then() callback` (L317-L322) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy.reissue.ready.then() callback.then() callback.then() callback` (L322-L322) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy.remint` (L327-L346) - Method
  - `src.modules.account.session.jwt-strategy.jwtStrategy.remint.then() callback` (L329-L338) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy.remint.then() callback.then() callback` (L333-L336) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy.remint.catch() callback` (L339-L346) - Function
  - `src.modules.account.session.jwt-strategy.jwtStrategy.list` (L354-L354) - Method
- `src/modules/account/session/jwt.ts`
  - `src.modules.account.session.jwt.mintRefreshToken` (L360-L414) - Class
  - `src.modules.account.session.jwt.mintRefreshToken.then() callback` (L367-L414) - Function
  - `src.modules.account.session.jwt.mintRefreshToken.then() callback.then() callback` (L392-L413) - Function
  - `src.modules.account.session.jwt.mintRefreshToken.then() callback.then() callback.then() callback` (L412-L412) - Function
  - `src.modules.account.session.jwt.startSession` (L434-L443) - Class
  - `src.modules.account.session.jwt.startSession.mintRefreshToken() callback` (L440-L443) - Function
  - `src.modules.account.session.jwt.continueSession` (L455-L465) - Class
  - `src.modules.account.session.jwt.continueSession.mintRefreshToken() callback` (L465-L465) - Function
  - `src.modules.account.session.jwt.createAccessToken` (L479-L482) - Class
  - `src.modules.account.session.jwt.createAccessToken.then() callback` (L480-L481) - Function
  - `src.modules.account.session.jwt.rememberOfRefreshToken` (L687-L696) - Class
  - `src.modules.account.session.jwt.rememberOfRefreshToken.then() callback` (L693-L693) - Function
  - `src.modules.account.session.jwt.rememberOfRefreshToken.catch() callback` (L695-L695) - Function
- `src/modules/account/session/listing.ts`
  - `src.modules.account.session.listing.listSessions` (L59-L88) - Class
  - `src.modules.account.session.listing.listSessions.then() callback` (L68-L88) - Function
  - `src.modules.account.session.listing.listSessions.then() callback.map() callback` (L85-L86) - Function
- `src/modules/account/session/mint-guard.ts`
  - `src.modules.account.session.mint-guard.SecondFactorRequiredError` (L20-L26) - Class
  - `src.modules.account.session.mint-guard.SecondFactorRequiredError.constructor` (L22-L25) - Constructor
- `src/modules/shop-tasks/services/outcome-unknown.ts`
  - `src.modules.shop-tasks.services.outcome-unknown.NamedSubject` (L26-L31) - Interface
  - `src.modules.shop-tasks.services.outcome-unknown.orderNamed` (L48-L54) - Class
  - `src.modules.shop-tasks.services.outcome-unknown.orderNamed.then() callback` (L51-L54) - Function
- `src/modules/shop/controllers/get-shop.ts`
  - `src.modules.shop.controllers.get-shop.getShop` (L18-L21) - Class
  - `src.modules.shop.controllers.get-shop.getShop.then() callback` (L20-L20) - Function
- `src/modules/sitemap/service.ts`
  - `src.modules.sitemap.service.entriesFor.links` (L59-L62) - Class
  - `src.modules.sitemap.service.entriesFor.links.languages.tags.map() callback` (L60-L60) - Function
- `src/types/auth-context.ts`
  - `src.types.auth-context.AuthContext` (L22-L96) - Interface
  - `src.types.auth-context.SessionClock` (L101-L109) - Interface
  - `src.types.auth-context.TenantCaller` (L140-L163) - Interface
  - `src.types.auth-context.PlatformCaller` (L166-L178) - Interface
  - `src.types.auth-context.CallerContext` (L189-L244) - Interface
  - `src.types.auth-context.TenantCallerContext` (L255-L257) - Interface
  - `src.types.auth-context.ResolveOptions` (L270-L276) - Interface
