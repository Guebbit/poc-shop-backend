---
source: src/infrastructure/security/config.ts
source_sha256: cfea81753551a15bbe95d8ae7c79e169daec77adfdd755ad720abea4379249f1
context_sha256: ad651f5fc0c14a594ac0e3e12e81bcd198a9908aef22f8584848963dde077042
generated_at: 2026-12-14T11:16:20.365616+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/security/config.ts

## Purpose
Declares the configuration slices that the security helpers read: the root secret for HMAC pseudonymisation and the key ring for PII field encryption. It keeps these key definitions in one place, apart from the helpers that use them.

## Key elements
- `pseudonymConfig`: a `defineConfig` slice named `pseudonymisation`. It has one field, `NODE_PSEUDONYM_KEY`, declared with `secret(...)`:
  - `minLength: 16`
  - `minBytes: 32`
  - `placeholder: 'your-pseudonym-key-here'`
  - `productionOnly: true`

  This is the root secret every HMAC pseudonym is derived from.
- `PII_ENCRYPTION_KEY_FIELD`: a `versionedKeyRing()` field definition. It only describes the shape of the key ring and does not require it.
- `piiConfig`: a `defineConfig` slice named `pii-encryption`. It maps `NODE_PII_ENCRYPTION_KEY` to `PII_ENCRYPTION_KEY_FIELD`. This is the slice the encryption helper reads.

## Relationships
- Imports `defineConfig` from `../config/define` and `secret` and `versionedKeyRing` from `../config/fields`.
- `pseudonymise.ts` and `pii-encryption.ts` sit in the same folder and are the consumers of `pseudonymConfig` and `piiConfig`.
- `src/modules/users/config.ts` is a graph neighbor. The file's comments say the module that requires the PII key owns that requirement. This file only exports the shape through `PII_ENCRYPTION_KEY_FIELD`.
- `src/app/config.ts` is also a graph neighbor. The file content does not show how the two interact.

## Notes
- Use relative imports only. `pseudonymise.ts` is on the logger's import chain, which jest's `globalSetup` loads outside path-alias resolution, so path aliases would break there.
- `PII_ENCRYPTION_KEY_FIELD` is exported separately from `piiConfig` so another module can reuse the field shape and decide for itself whether the key is required. Deleting that module then deletes the requirement.
- See `docs/operate/configuration.md#who-owns-what` for the ownership conventions.
