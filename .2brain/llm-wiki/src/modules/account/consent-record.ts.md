---
source: src/modules/account/consent-record.ts
source_sha256: 4c5c796e7a8282f7b0712dffceed0bd3a663e5cf21979016f701114bd848e89a
context_sha256: 477722f14f0ee9ba59ed682d3b04c7d7a2f943daa8c3f1b23bf4508e7ee2e47e
generated_at: 2026-12-14T11:27:16.476680+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/consent-record.ts

## Purpose
Builds the consent-related fields stored on an account record: which Terms version was accepted and when, and the optional analytics-consent choice with its timestamp. It exists so the controller can later show who agreed to what, and when.

## Key elements
- `termsVersion()` returns the configured Terms version label (`NODE_TERMS_VERSION` from `accountConfig()`, default `1`). `GET /config` publishes it (`src/app/config-routes.ts`).
- `termsAcceptance()` returns `{ termsAcceptedAt: new Date(), termsVersion }`, a record of accepting the terms now. It is stamped by signup, provider sign-in, and the first password set on a staff-created account.
- `analyticsAnswer(analyticsConsent)` takes the signup's optional checkbox value. If it is `undefined`, it returns `{}`. Otherwise it returns `{ analyticsConsent, analyticsConsentAt: new Date() }`.

## Relationships
- Reads configuration through `accountConfig()` in `src/modules/account/config.ts`.
- The neighbor files `src/modules/account/services/signup.ts`, `src/modules/account/services/oauth.ts` and `src/modules/account/services/password-reset.ts` fit the stamping contexts the docs describe: signup, provider sign-in, and first password set. The file content doesn't show their exact calls.
- `src/modules/account/services/index.ts`, `src/modules/account/module.ts`, `src/modules/orders/services/place.ts` and `scenarios/users.ts` are also graph neighbors. The file content doesn't show how they use it.

## Notes
- An absent analytics answer means nobody was asked. Nothing is recorded, and a banner choice may still apply.
- Every call to `termsAcceptance()` and `analyticsAnswer()` creates a fresh `Date`, so the timestamps reflect call time.
- The module's `@see` points to `docs/understand/data-protection.md#cookies-the-backend-sets`.
