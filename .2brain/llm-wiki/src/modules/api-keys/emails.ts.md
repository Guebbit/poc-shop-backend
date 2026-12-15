---
source: src/modules/api-keys/emails.ts
source_sha256: f982311600946a81c97e6db8ad8f95e36d36843b58b0ad43186f238b86e944e5
context_sha256: 0fa59fa9480c8b517205239c7bc4e0ed8f5d57ebf8a3ea2491e019ecb6d97098
generated_at: 2026-12-14T12:07:52.925997+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/emails.ts

## Purpose
Holds the copy for every email the api-keys module sends, resolved into finished strings. It follows the same rule as `@modules/account/emails`: language is an argument, the output is finished text, and the template only interpolates. There are two emails. One goes to a person who just minted a credential. The other goes when their credentials were revoked wholesale, either because the account may be compromised or because a staff member's last authenticator app was removed.

## Key elements
- `KeysRevokedReason` is a type: `SessionsRevokedReason` (from `@modules/account`) or `'authenticator-removed'`. It says why a person's keys were revoked wholesale.
- `apiKeyMintedEmail(locale, keyName, credential, expires)` builds the notice sent to the minter when a credential is created.
  - It uses template `api-keys.minted` and takes the recipient's locale.
  - `credential` is the public display id, never the secret.
  - `expires` arrives already formatted.
  - The body interpolates `name`, `credential` and `expires`.
  - The email carries no secret and no link that acts.
  - A stolen session that mints a key would otherwise be silent, and the key outlives the session.
- `apiKeysRevokedEmail(locale, reason, credentials)` builds the wholesale-revocation notice.
  - It uses template `api-keys.revoked`.
  - The body key is chosen by reason: `api-keys.email-revoked.body-${reason}`.
  - `credentials` is a list of lines, each a label plus public display id, joined with `", "` into `list`.

Both functions return an `EmailContent` with `template`, `subject` and `data`. `data` holds `locale`, `pageMetaTitle`, `greeting`, `body`, `advice` and `footer`, and the revoked email adds `list`. The shared `email.footer` key supplies the footer.

## Relationships
- `src/infrastructure/adapters/mailer.ts` supplies the `EmailContent` type that both functions return. `tests/unit/infrastructure/adapters/mailer-templates.test.ts` covers the mailer templates.
- `src/infrastructure/i18n/index.ts` supplies `translator(locale)`, which produces the `t` function used for all strings. `src/infrastructure/i18n/context.ts` is a neighbor, but this file does not use it directly.
- `src/modules/account/index.ts` is where `SessionsRevokedReason` is imported from; it is extended into `KeysRevokedReason`. `src/modules/account/domain/revocation.ts` is a related neighbor, but this file does not import it directly.
- `src/modules/api-keys/services/api-keys.ts` and `src/modules/api-keys/index.ts` are the module's service and public entry point. They are the likely consumers of these builders.
- `src/modules/api-keys/tests/unit/emails.test.ts` is the unit test for this file.

## Notes
- The `body-${reason}` key is built dynamically. Every `KeysRevokedReason` value needs a matching `api-keys.email-revoked.body-<reason>` translation, including `body-authenticator-removed`.
- Callers must pass the recipient's own locale and a pre-formatted expiry. The file does no formatting.
