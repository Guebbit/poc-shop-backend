---
source: scenarios/support/doubles/account/development.ts
generated_at: 2026-12-19T10:35:44.490266+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/doubles/account/development.ts

## Purpose
Declares the `account` module's development double. It registers a fake OAuth provider so the module owns its own stand-in, which lives in the same folder as `./oauth-fake`.

## Key elements
- `registerDevelopmentDouble(): void` registers the fake provider with the OAuth registry under the name `fake`. It does this by calling `registerOAuthProvider('fake', () => fakeOAuthProvider)`.

## Relationships
- **`scenarios/support/doubles/account/oauth-fake.ts`** supplies `fakeOAuthProvider`, which is the provider instance this file registers.
- **`src/modules/account/oauth/providers/index.ts`** supplies `registerOAuthProvider`, the registry function this file calls.

## Notes
- The second argument to `registerOAuthProvider` is a factory, not a value. The OAuth registry re-asks whether a provider is configured on every call, and the fake always is.
- `../development.generated.ts` collects `registerDevelopmentDouble` from every folder that declares it, and only `scenarios/support/development-doubles.ts` calls that list.
- Jest's `scenarios/support/doubles/register.ts` does not call the collected list. A test that wants the fake must import and call this registration by hand.
