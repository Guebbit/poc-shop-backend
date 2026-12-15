---
source: src/modules/users/config.ts
source_sha256: 36eef3eea357c0a110dc08ad43a20fa21f6cb1caa3d47eec3b3e1e6500b224b7
context_sha256: 16857d38c0fe7379b70b11c95cffd5d6e26eab7c8a6c4486c298049ca4f1e116
generated_at: 2026-12-14T14:33:35.847632+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/config.ts

## Purpose
Declares the `users` module's configuration: the encryption key under which personal fields (PII) are encrypted, and the privacy-notice link that other modules' mails carry into the paired frontend. The requirement that the key be set lives here, not in the security adapter, so removing the module removes the requirement.

## Key elements
- `usersConfig` — result of `defineConfig({ name: 'users', shape })`, with two fields:
  - `NODE_PII_ENCRYPTION_KEY` — built from `PII_ENCRYPTION_KEY_FIELD` via `withPresence`, requiring `minLength: 16` and `minBytes: 32`. It rejects the placeholder `'your-pii-encryption-key-here'`.
  - `NODE_FRONTEND_LINK_PRIVACY` — a `text` field whose default is the `privacy` link row.
- `privacyFrontendLink(locale)` — returns the frontend privacy-notice URL for the given mail language. It calls `frontendLink` with `usersConfig().NODE_FRONTEND_LINK_PRIVACY` and the locale.
- `LINKS` (module-private) — `ownLinkRows('links', { privacy: linkTemplate })`. It reads the privacy row that `site` declares.

## Relationships
- `src/infrastructure/config/define.ts` and `src/infrastructure/config/fields.ts` supply `defineConfig`, `text` and `withPresence`.
- `src/infrastructure/http/frontend-link.ts` supplies `frontendLink`, `linkTemplate` and `ownLinkRows`, which build the link and resolve the link row.
- `src/infrastructure/security/config.ts` exports `PII_ENCRYPTION_KEY_FIELD`, a shape-only field definition that this file wraps with presence rules.
- `src/infrastructure/config/shared-rules/frontend-links.ts` is a graph neighbor. The file content doesn't show how the two interact.
- `src/modules/account/emails.ts` (with its unit test `src/modules/account/tests/unit/emails.test.ts`) and `src/modules/orders/services/purchase-hold-records.ts` are neighbors that likely consume the privacy link. The file content doesn't show this.
- `src/modules/users/module.ts` and `src/modules/users/services/index.ts` are in the same module. The file content doesn't show how they use this config.

## Notes
- A missing or misspelt `privacy` link row stops the boot.
- `addresses` (`tier:shop`) encrypts under the same key. Every tier that has `addresses` also has `users`, so requiring the key here covers both.
- The placeholder check exists because a value encrypted under the shipped placeholder is recoverable by anyone who has read the repository. The same guard applies to `NODE_TOTP_ENCRYPTION_KEY`.
- See `docs/operate/configuration.md#who-owns-what` for configuration ownership.
