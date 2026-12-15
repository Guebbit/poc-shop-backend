---
source: src/modules/orders/domain/anonymization.ts
source_sha256: f181bfa622b2e0aaedaf163ca601e56c10291e55a0f243d44deb84b241c3032d
context_sha256: 7f50cad9fc19ff591679ce13b9ebff9cdb7d0217d9047863af151abeeac29788
generated_at: 2026-12-15T06:19:07.155111+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/domain/anonymization.ts

## Purpose
Defines the placeholder email an anonymised order carries in place of the buyer's real address. The schema requires an email, so anonymisation overwrites it with this constant instead of leaving it empty.

## Key elements
- `ANONYMIZED_EMAIL` — the constant `'anonymized@deleted.invalid'`. Per its doc comment, it is what `scrubDueForAnonymization` writes over `email`. The `.invalid` TLD never resolves (RFC 6761 section 6.4), so any mail sent to it is a guaranteed bounce.

## Relationships
- `src/modules/orders/services/notify.ts` and `src/modules/orders/tests/unit/notify.test.ts` are listed as neighbors. The doc comment says buyer mails skip this address, which suggests the notification path checks for it. The visible content does not confirm how.
- `src/modules/orders/domain/billing.ts` and `src/modules/orders/tests/integration/billing-address.test.ts` are also graph neighbors. This file does not show how they use the constant.

## Notes
- `scrubDueForAnonymization` is referenced in the comment but is not defined or imported here. It lives elsewhere.
- Code that sends buyer mail should treat this value as "do not send". Mailing it only produces a bounce.
