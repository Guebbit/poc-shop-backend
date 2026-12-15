---
source: src/modules/site/services/operator-identity.ts
source_sha256: 539ce7f00df686b26c5b3e5bfeb7d7988db588104e18b725fbff6df0bc74e6ba
context_sha256: d86e979fe325d18a579934b05691fd5844ab7e820a304ae9a159b0ca5402d500
generated_at: 2026-12-14T14:15:56.768857+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/site/services/operator-identity.ts

## Purpose
Reads the site operator's legal identity (the provider details a visitor is entitled to under e-Commerce Directive Art. 5(1) and GDPR Art. 13(1)(a)) live from `siteConfig`. `GET /config` publishes it and other modules print it. It also supplies a boot check for modules that cannot run without an operator.

## Key elements
- `operatorIdentity()` returns an `Operator`. Required fields are `legalName`, `street`, `city`, `zip` and `country`. `vatNumber`, `tradeRegister`, `registrationNumber` and `phone` are included only when set. `email` is `NODE_LEGAL_EMAIL`, falling back to `supportEmail()`. It throws `ConfigError` if a required variable is unset.
- `operatorIdentityIfSet()` returns the identity only when all five required variables are defined. Otherwise it returns `undefined`.
- `requireOperator(owner)` returns a slice `check(config, environment)` function. It reads the site slice for the given environment and returns one message per unset required variable, in the form `"<NAME> is required with <owner>"`.
- `requiredValue` (private) throws `ConfigError` (`Invalid configuration (site): <name> is required`) for an `undefined` value.
- `REQUIRED` (private) is the list of the five variables: `NODE_LEGAL_NAME`, `NODE_LEGAL_STREET`, `NODE_LEGAL_CITY`, `NODE_LEGAL_ZIP` and `NODE_LEGAL_COUNTRY`.

## Relationships
- `src/modules/site/config.ts` (`siteConfig`) is the source of all the `NODE_LEGAL_*` values. It is read on each call, and it is also read for a given environment inside the boot check.
- `src/infrastructure/config/define.ts` provides `ConfigError`.
- `src/infrastructure/config/store.ts` provides the `Environment` type for the check signature.
- `src/infrastructure/adapters/config.ts` provides `supportEmail()`, the fallback contact email.
- `src/types/index.ts` provides the `Operator` type.
- Its tests are in `src/modules/site/tests/unit/operator-identity.test.ts`.
- The neighbor list includes the `invoicing`, `orders`, `shop` and `site` config files and modules, `src/modules/invoicing/services/issue-invoice.ts`, `src/modules/orders/emails.ts`, `src/modules/shop/service.ts`, `src/modules/site/module.ts` and `src/modules/site/services/index.ts`. The file content does not show how each of them uses this file. The `owner` parameter and the "is required with the shop" example suggest that module configs pass their own name to `requireOperator`.

## Notes
- `NODE_ENV=test` skips the boot check. `requiredValue` therefore throws in tests that forgot to set a variable, instead of leaving `undefined` on a legal notice.
- `requireOperator` returns `[]` when the site slice itself is invalid. The site slice reports that problem on its own.
- Optional fields are omitted entirely rather than set to `undefined`. Empty-string values are also omitted, because the check is truthiness.
