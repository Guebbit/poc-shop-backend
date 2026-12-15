---
source: src/modules/account/session/account-view.ts
source_sha256: 6b0a21714adbc22b952a427407b388b10d160853b8eb0aba9f0ea486b8129539
context_sha256: d9997e280a7560f14d34eb376c21777b011db07431b1399d7a1d1f65704cdeff
generated_at: 2026-12-14T11:42:44.321107+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/session/account-view.ts

## Purpose
Builds what a session answer carries beyond its credential: the caller's CASL abilities, the idle-clock activity, and, on sign-in, the full account. A client then needs no follow-up read. The client's copy of the abilities only decides what to render. Every request is re-evaluated server-side.

## Key elements
- `activityOf(context)` (exported): builds `SessionActivity` with `lastActiveAt`, plus `idleTimeoutSeconds` and `idleRemainingSeconds` when an idle limit applies. It adds `lifetimeRemainingSeconds` when a staff lifetime cap applies. With no `sessionClock` (a fresh sign-in), both countdowns start whole.
- `accountViewOf(user, context)` (exported): builds the `AccountView` for `GET /account`. It combines `accountUserService.toAccount`, `abilities` and `activity` with every registered module's `accountView(userId)` part.
- `abilitiesOfUser(userId)` (exported): returns the abilities for a refresh. It resolves a context via `resolveProof` with a synthetic "just now" proof, and returns `undefined` if the account may no longer authenticate.
- `withAccountView(issued, userId, proof)` (exported): attaches `account` to the issued session as `AuthTokens`. It returns the bare credential if the context or user is missing.
- `setAccountViews(registered)` (exported): replaces the list of module `accountView` providers. It is called once at boot and again by tests.
- `abilitiesOf` (internal): returns `Abilities` with separate packed `tenant` and `platform` rule lists, an optional `tenantId`, `grantableRoles`, `secondFactorRequired` and `version`.
- `rulesFor` (internal): packs a caller's rules with CASL `packRules`.
- `modelVersion` (internal): a fingerprint of the `PERMISSION_RULES` ids. It changes when rules change, not when a role is edited.
- `AppModule.accountView` (module augmentation): an optional hook on the kernel's `AppModule` type.
- `AccountViewPart` (internal type): the members a module may add. The base keys (`Account` fields, `abilities`, `activity`) are typed `never` so a module cannot overwrite them.

## Relationships
- **`@kernel/ability`**: `buildAbility` produces the rules that are packed.
- **`@kernel/permissions`**: supplies `callerInScope`, `permissionModelVersion`, `staffRoleWithheld` and `PERMISSION_RULES`.
- **`@kernel/registry`**: its `AppModule` interface is augmented with `accountView`.
- **`@modules/access`**: `grantableRoles('tenant', permissions)` fills `grantableRoles`. The comment says this is the same rule as the 409 the user writes answer.
- **`./auth-context`**: `resolveProof` resolves the `AuthContext`.
- **`./idle`**: `idleLimitMilliseconds` and `staffCapEndsAt` feed `activityOf`.
- **`./strategy`**: supplies the `IssuedSession` type.
- **Controllers**: the doc comments name `GET /account`, login, its second step (2FA), restore and refresh as users of this file. Of those, `get-account.ts`, `post-login.ts`, `post-login-2fa.ts`, `post-login-restore.ts` and `get-refresh-token.ts` are graph neighbors. `post-email-change.ts` and `post-session-touch.ts` are also neighbors, but the file's content does not show how they use it.
- **`src/modules/account/module.ts`**: the doc comment on `setAccountViews` says it is called once at boot from the account module's `onRegistered`.
- **`@modules/users/friends/account`**: `accountUserService` supplies `toAccount` and `findByIdWithPendingEmail`.

## Notes
- The tenant and platform rule lists stay separate on purpose. The permission model does not let either scope satisfy the other.
- `accountViews` is module-level mutable state and is empty until `setAccountViews` is called.
- Module parts are merged with `Object.assign`. The type keeps their keys disjoint from the base keys, so merge order does not matter.
- If any module's `accountView` rejects, the whole answer fails.
- `secondsUntil` rounds down and clamps at zero, so a client countdown never outlasts the server's.
- A caller with no tenant has `tenantId` omitted, not `null`, because the contract has no nullable field.
- The `packRules(...) as PackedRules` cast only narrows. The contract cannot express CASL's tuple type.
