---
source: src/modules/account/session/auth-context.ts
source_sha256: d60bea53d152d0f0632b895a70e8dbc3464c4ccb7554eacee824fab7044f8d52
context_sha256: 01c4bd0e08e950d8d6f10af7246aecb440684e2f32003edbc889aae2642954b1
generated_at: 2026-12-14T11:42:58.999293+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/session/auth-context.ts

## Purpose
Turns "this session proved itself at `authTime` via `amr`" into the `AuthContext` that guards read. It holds the part of request resolution shared by both session modes (cookie and JWT). Each mode only converts a credential into a proof. This file decides what the proof is worth: whether the account may still authenticate, whether the session epoch has invalidated the proof, and which roles the account holds now.

## Key elements
- **`SessionProof`** (interface): `authTime` is the epoch seconds of the last real proof. It is copied forward on a refresh and renewed only by reauthentication. `amr` is a readonly list of RFC 8176 values.
- **`resolveProof(userId, proof)`**: returns `Promise<AuthContext | undefined>`. The steps are:
  1. Load the account with `accountUserService.findAuthenticatableById`.
  2. Return `undefined` if the account is missing or `predatesSessionEpoch(proof.authTime, user.tokensValidAfter)` is true.
  3. Read roles fresh with `accessService.rolesOf(user.id, DEPLOYMENT_TENANT_ID)`.
  4. Build the context. It contains:
     - `id`, `email`, `username`, `imageUrl`, `roles`
     - `tenantId`, which is always `DEPLOYMENT_TENANT_ID`
     - `authTime`
     - `amr`, a copy of the proof's array
     - `twoFactorArmed`, true when `twoFactorEnabledAt` is set
     - `authenticatorArmed`, true when `authenticatorEnabledAt` is set
     - `verified`, true when `verifiedAt` is truthy
     - `analyticsConsent`, included only when `analyticsConsentAt` is set

## Relationships
- **`src/modules/users/friends/account.ts`**: exports `accountUserService`, whose scoped `findAuthenticatableById` lookup supplies the account (not `findById`).
- **`src/modules/access/index.ts`**: exports `accessService`, whose `rolesOf` supplies the roles.
- **`src/kernel/access/tenant.ts`**: provides `DEPLOYMENT_TENANT_ID`, used for both the role lookup and `tenantId`.
- **`src/modules/account/domain/epoch.ts`**: `predatesSessionEpoch` implements the session-epoch check.
- **`src/types/auth-context.ts`** (re-exported via `@types`): defines the `AuthContext` type that is returned.
- **`cookie-strategy.ts` and `jwt-strategy.ts`**: these are the two session modes the module comment refers to. Their unit tests are in the neighbor list. The file's text does not show how they call it.

## Notes
- An unknown, deactivated or soft-deleted account and a proof older than the epoch both give `undefined`. Downstream code cannot tell the two cases apart.
- Deactivation takes effect on the next request, not the next login, because the lookup is scoped to authenticatable accounts.
- Roles, factor-armed flags, `verified` and `analyticsConsent` are read fresh on every resolution, so changes apply to the next request whatever the session carries.
- The user document has no `role` field. Role memberships come only from `rolesOf`, with no fallback. A `null` role in either scope means no role there. `keysInScope` (`src/kernel/permissions.ts`) turns that into the audience's keys alone for a tenant, or an empty set for the platform.
- `tenantId` is a fixed deployment constant. A request cannot name it.
- `analyticsConsent` is omitted until the account has answered. A stored answer is never overridden by a pre-sign-in banner choice.
