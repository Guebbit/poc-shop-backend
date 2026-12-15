---
source: scenarios/support/doubles/account/development.ts
generated_at: 2026-12-14T10:08:51.177464+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/doubles/account/development.ts

## Purpose
The `account` module's development double: it registers a fake OAuth provider so the module owns its own stand-in. It lives in its own folder alongside `./oauth-fake`.

## Key elements
- `registerDevelopmentDouble()` — calls `registerOAuthProvider('fake', () => fakeOAuthProvider)`, registering the fake provider under the name `fake`. It takes no arguments and returns `void`.

## Relationships
- `scenarios/support/doubles/account/oauth-fake.ts` (`./oauth-fake`) — supplies `fakeOAuthProvider`, the provider object this file registers.
- `src/modules/account/oauth/providers/index.ts` — supplies `registerOAuthProvider`, the OAuth registry entry point this file calls.

## Notes
- The registration is a factory (`() => fakeOAuthProvider`), not a value. The OAuth registry re-asks "is it configured" on every call, and this fake always is.
- Per the file's header comment, a generated `development.generated.ts` collects `registerDevelopmentDouble` from every folder that declares it, and only `scenarios/support/development-doubles.ts` calls that list.
- Jest's `register.ts` does not call the collected list, so a test that wants the fake must import and register it by hand.
- The exported name `registerDevelopmentDouble` is the convention the generated collector looks for.
