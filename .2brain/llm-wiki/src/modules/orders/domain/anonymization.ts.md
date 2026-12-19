---
source: src/modules/orders/domain/anonymization.ts
source_sha256: f181bfa622b2e0aaedaf163ca601e56c10291e55a0f243d44deb84b241c3032d
context_sha256: 0c5e933494d8a64aeaaaf367dc727d90f9550f57397347249a51cd891d29f080
generated_at: 2026-12-19T11:40:27.616000+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/anonymization.ts

## Purpose
Defines the placeholder email that an anonymised order carries in place of the buyer's real email. The order schema requires an email, so anonymisation needs a value to write over it. The file holds that value as a single constant.

## Key elements
- `ANONYMIZED_EMAIL` — the constant `'anonymized@deleted.invalid'`. Per its doc comment, it is what `scrubDueForAnonymization` writes over `email`. That function is not defined in this file.

## Relationships
The file has no imports, so nothing here depends on other files. The neighbor files (`src/modules/orders/domain/billing.ts`, `src/modules/orders/repository.ts`, `src/modules/orders/services/notify.ts`, `src/modules/orders/tests/integration/billing-address.test.ts` and `src/modules/orders/tests/unit/notify.test.ts`) are linked to it in the dependency graph. The visible content doesn't show how each one uses it.

The doc comment does say that buyer mails skip this address, so the notification code in `src/modules/orders/services/notify.ts` and its unit test `src/modules/orders/tests/unit/notify.test.ts` are the likely consumers. The file doesn't confirm that.

## Notes
- The `.invalid` TLD never resolves (RFC 6761 section 6.4). A mail sent to this address is a guaranteed bounce, which is why buyer mails skip it.
- To detect an anonymised order, compare against this constant rather than a hard-coded string.
