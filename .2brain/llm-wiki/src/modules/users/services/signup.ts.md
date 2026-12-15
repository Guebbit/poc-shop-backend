---
source: src/modules/users/services/signup.ts
generated_at: 2026-12-14T14:42:08.595438+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/signup.ts

## Purpose
Account-creation service for the users module. It wraps `userRepository` with narrowly typed entry points for each way an account can come into existence (self-service signup, OAuth signup, an anti-automation decoy) and for linking/unlinking OAuth providers. The narrow field types are the point: each caller can set only the fields its flow is allowed to set.

## Key elements
- `buildSignupDecoy(data)` builds a user document via `userRepository.build` without persisting it. The anti-automation path uses it to return a real-looking document for a policy-refused attempt. Its input type is `SignupDecoyFields`.
- `registerSelfService(data)` calls `userRepository.create`. Its input type is `SelfServiceSignupFields`, which excludes `verifiedAt`, `active` and `oauthAccounts`. It grants no role, so the account is `unverified` until `verifiedAt` is set (computed, not stored).
- `registerFromOAuth(data)` calls `userRepository.create`. Its input type is `OAuthSignupFields`, which includes `verifiedAt`, `active` and `oauthAccounts`. The provider vouches for the identity, so the account is a `customer` from its first request.
- `unlinkOAuthAccount(userId, provider)` delegates to the repository and returns a `Promise<boolean>`: `false` if the provider was never linked.
- `linkOAuthAccount(userId, account, session)` delegates to the repository inside the caller's `ClientSession` transaction. It returns whether the link was written, and `false` if the account already holds that provider.
- Exported field types: `SignupDecoyFields`, `SelfServiceSignupFields` and `OAuthSignupFields`, each a `Pick<UserDocument, ...>`.

## Relationships
- `src/modules/users/repository.ts`: every function delegates to `userRepository` (`build`, `create`, `unlinkOAuthAccount`, `linkOAuthAccount`). The `account` parameter type of `linkOAuthAccount` is derived from the repository's own signature.
- `src/modules/users/model.ts`: supplies `UserDocument`, which all three field-set types pick from.
- `src/modules/users/friends/account.ts`: the `account` flows are the callers. `linkOAuthAccount` has no checks of its own, since `account` has already verified the provider's claim (`friends/account.ts`). `account` also runs the anti-automation checks, the duplicate-email pre-check and the verification email around `registerSelfService`.

## Notes
- `registerSelfService` and `registerFromOAuth` have identical bodies. They are kept separate on purpose, so that passing the wrong field set is a compile-time error. In particular, `verifiedAt`/`active`/`oauthAccounts` must not be accepted from self-service signup, or it could skip email verification.
- Self-service signup deliberately does not go through the admin-panel `create()` orchestration (role assignment, admin audit/analytics).
- The decoy type excludes `verifiedAt`, which is never persisted on that path anyway.
- `linkOAuthAccount` requires a `session` so the link and the deletion of the link token happen in one transaction.
