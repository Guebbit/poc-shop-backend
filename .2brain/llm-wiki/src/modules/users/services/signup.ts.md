---
source: src/modules/users/services/signup.ts
source_sha256: 6e78c76d306af5373e58a57e6850be1ebd57cfd7c47401529cebaa874c920db5
context_sha256: d615a577e7e17913fe500cb29302223822e100c3ecb5e9d28fcf84cd2ac173bf
generated_at: 2026-12-15T06:33:26.405761+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/services/signup.ts

## Purpose
Account-creation helpers for the `account` flows: self-service signup, OAuth-vouched signup, the anti-automation decoy, and OAuth link/unlink. The functions are thin wrappers over `userRepository`. The file exists mainly to define a separate, narrowly typed field set for each entry point, so callers can't pass fields they shouldn't.

## Key elements
- `SignupDecoyFields` / `buildSignupDecoy(data)`: builds a user document through `userRepository.build` without persisting it. Signup's anti-automation path returns it so a policy-refused attempt looks like a real one. The type is limited to email, username, image/thumbnail URLs, analytics consent fields, and terms fields.
- `SelfServiceSignupFields` / `registerSelfService(data)`: persists a self-service signup via `userRepository.create`. The type includes `password`, `pendingImageKey` and `locale`. It deliberately excludes `verifiedAt`, `active` and `oauthAccounts`. The account stays an `unverified` audience until `verifiedAt` is set, which is computed rather than stored. No role is granted.
- `OAuthSignupFields` / `registerFromOAuth(data)`: persists an account from a federated identity via `userRepository.create`. This is the only path whose type allows `verifiedAt`, `active` and `oauthAccounts`. The provider vouches for the identity, so the account is a `customer` from its first request.
- `unlinkOAuthAccount(userId, provider)`: calls `userRepository.unlinkOAuthAccount`. It resolves to a boolean indicating whether a link was removed; it is `false` if the provider was never linked.
- `linkOAuthAccount(userId, account, session)`: calls `userRepository.linkOAuthAccount` inside the caller's Mongoose `ClientSession`. The session is the transaction that also deletes the link token. It resolves to a boolean indicating whether the link was written; it is `false` if the account already holds that provider.

## Relationships
- `src/modules/users/model.ts`: supplies `UserDocument`. Every `*Fields` type is a `Pick` of it.
- `src/modules/users/repository.ts`: provides `userRepository` (`build`, `create`, `linkOAuthAccount`, `unlinkOAuthAccount`). Every function here delegates to it. The `account` parameter type of `linkOAuthAccount` is derived from the repository method's signature.
- `src/modules/users/friends/account.ts`: the `account` flows that call these functions. It runs the anti-automation checks, the duplicate-email pre-check and the verification email around them. It also verifies the provider's claim before linking, so `linkOAuthAccount` does no check of its own.

## Notes
- `registerSelfService` and `registerFromOAuth` have identical bodies. They are kept separate on purpose, so the compile-time field narrowing catches a caller passing the wrong field set.
- Neither register function is the admin-panel `create()` path. That path handles role assignment and admin audit/analytics, which these functions skip.
- `verifiedAt` is never persisted on the decoy, and `SignupDecoyFields` excludes it.
