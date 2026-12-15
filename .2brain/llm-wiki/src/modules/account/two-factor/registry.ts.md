---
source: src/modules/account/two-factor/registry.ts
source_sha256: 62c26f7e755bb6bb8faa1a394cddfaba4a7216d673342a5044e9de6205441793
context_sha256: 9388045d79efb2a691985bcf4a3efbd5a30e95639035d7d27b78887ba94eb337
generated_at: 2026-12-14T12:02:05.646281+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/registry.ts

## Purpose
Defines the set of second-factor methods this deployment can run and the `TwoFactorMethodHandler` interface each must satisfy. Services, controllers and the contract work with a `method` string and a handler looked up from it, so adding a channel means adding a handler here instead of a branch in the login flow.

## Key elements
- `MethodEligibility`: `{ enrollable, reason? }`. It says whether an account may enroll a method, with a translated reason when it may not.
- `FactorCheck`: `'matched' | 'missed' | 'unread'`. `unread` means nothing was compared, for example an unreadable app secret or a delivered code that is gone or expired. Only `missed` counts as a wrong guess.
- `TwoFactorMethodHandler`: the per-method interface.
  - `name`: the wire name.
  - `delivers`: true if the server sends the code, false if it comes from the user's device.
  - `available()`: whether the deployment can run the method at all.
  - `eligibility(user)`: whether this account may enroll it.
  - `target(user)`: a masked destination for delivered methods, `undefined` for device methods.
  - `setup(user, entry, context)`: starts enrollment and returns a `TwoFactorSetup`.
  - `verify(user, entry, code)`: checks a code and returns a `FactorCheck`.
  - `send?(user, entry, context)`: delivers a fresh code and returns a `TwoFactorDelivery`. It is present exactly when `delivers` is true.
- `HANDLERS` (private): `[totpMethod, emailMethod]`. The order is the order clients should offer the methods, with the device method first.
- `availableTwoFactorMethods()`: the handlers whose `available()` returns true.
- `twoFactorMethod(name)`: looks up an available handler by wire name. An unknown method and an unavailable one both return `undefined`, on purpose.
- `orderedEntries(entries)`: pairs a user's stored `twoFactorMethods` entries with their handlers in `HANDLERS` order. Entries with no matching available handler are dropped.

## Relationships
- Imports `totpMethod` from `methods/totp` and `emailMethod` from `methods/email`, and registers both.
- Imports `authTwoFactorDisableTotal` from `../metrics`.
- Imports the types `TwoFactorMethodRecord` and `UserDocument` from `@modules/users`, and `CallerContext`, `TwoFactorSetup` and `TwoFactorDelivery` from `@types`.
- The services (`two-factor-enrollment`, `two-factor-lockout`, `two-factor-outcomes`, `reauth`), `delivered-code-verify`, and the `src/modules/account/two-factor/index.ts` barrel sit around it in the dependency graph. They are the layers that resolve handlers and drive enrollment and verification. This file does not show how each one uses it.

## Notes
- Handlers mutate the entry they are given. They persist nothing except their own conditional writes, such as TOTP's replay mark or a delivered code being spent or counted. The calling service persists everything else in one write covering the factor, the backup codes and the account flag.
- Delivered methods have a cooldown, an expiry and an attempt ceiling. Device methods have a replay guard instead.
- At module load, `authTwoFactorDisableTotal` is incremented by 0 for every combination of method (`all` plus each handler name) and status (`success`, `failure`). This makes the series exist from startup, so failure alerts see the first failure after a restart.
- `twoFactorMethod` and `orderedEntries` both go through `availableTwoFactorMethods()`. A method that is disabled in this deployment therefore disappears from lookups and from ordered lists.
