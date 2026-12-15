---
source: src/modules/api-keys/audit.ts
source_sha256: 5335ca448a21758ad08756a47bdd9add5c5b951d1711c786d1f30a971723272e
context_sha256: 7d0c7a9c3f5c10bf90c423e801509c3de80e24749c3183feb7c1edf48e7f7c07
generated_at: 2026-12-14T12:07:21.660757+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/audit.ts

## Purpose
Declares the audit actions the api-keys module emits. A credential's mint and revoke are the kind of write that later data-protection or incident questions are asked about, so both are audited. The module registers its actions into the app-wide audit vocabulary through TypeScript declaration merging (augmentation) rather than a central list.

## Key elements
- `apiKeysAuditActions`: a `const` object of action strings.
  - `ADMIN_API_KEY_MINTED` = `'admin.api_key.minted'`
  - `ADMIN_API_KEY_REVOKED` = `'admin.api_key.revoked'`
  - `SYSTEM_API_KEYS_REVOKED_ON_COMPROMISE` = `'system.api_keys.revoked_on_compromise'`. This action means every credential a person minted was revoked. The cause is either a possibly compromised account or the removal of a staff member's last authenticator app. `metadata.reason` says which.
- `AuditActionMap` augmentation: a `declare module '@infrastructure/observability/audit'` block that adds an `apiKeys` entry. Its type is the union of the values of `apiKeysAuditActions`.

## Relationships
- `src/modules/api-keys/services/api-keys.ts` is the API-keys service in the same module. Mint and revoke are the writes this file's actions describe, so the service is the likely emitter. That is not visible in this file.
- `src/modules/api-keys/tests/integration/outcomes.test.ts` is the integration test neighbor. It is probably where these actions are checked, but this file doesn't show that.

## Notes
- The file has no runtime logic. Only the constant exists at runtime. The `declare module` block is type-level only.
- `as const` keeps the action strings as literal types, which the `AuditActionMap` union depends on.
- Action names follow a prefix convention: `admin.` for admin-initiated actions and `system.` for automated ones.
- The header comment refers to another module's `audit.ts` for the reasoning behind the augmentation pattern.
