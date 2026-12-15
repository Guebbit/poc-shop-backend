---
source: scenarios/support/doubles/account/development.ts
generated_at: 2026-12-15T05:53:59.358452+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/doubles/account/development.ts

## Purpose
Declares the `account` module's development double: a fake OAuth provider. The file sits in the module's own `doubles/account` folder, next to `./oauth-fake`, so the module owns its stand-in.

## Key elements
- `registerDevelopmentDouble(): void` registers the fake provider with the OAuth registry under the name `fake`. It does this by calling `registerOAuthProvider('fake', () => fakeOAuthProvider)`.

## Relationships
- **`./oauth-fake`** (`scenarios/support/doubles/account/oauth-fake.ts`): supplies `fakeOAuthProvider`, the object this file registers.
- **`@modules/account/oauth/providers`** (`src/modules/account/oauth/providers/index.ts`): supplies `registerOAuthProvider`, the registry entry point this file calls.

## Notes
- The registration is a factory (`() => fakeOAuthProvider`), not a value. The OAuth registry re-checks whether a provider is configured on every call, and this one is always configured.
- Per the file's module comment, a generated list (`../development.generated.ts`) collects `registerDevelopmentDouble` from every folder that declares it, and only `scenarios/support/development-doubles.ts` calls that list. Jest's `../register.ts` does not call it, so a test that wants the fake must import and register it by hand.
