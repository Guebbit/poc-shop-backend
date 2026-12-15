---
source: scenarios/subjects.ts
source_sha256: c0cb71839c7c2cc00cc3c0de3e7b1a271e5b97b89bcd9415e41aaa195b49bdfd
context_sha256: 4d4c24e3c78d8c561ebb8ebcc9f3a83cfeca7431d784a7129c2fddcf70501c77
generated_at: 2026-12-14T10:07:59.550000+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/subjects.ts

## Purpose
Exposes the named ids and credentials of Core's two seeded accounts (admin and ordinary user) for consumers that can't import module code but still need to target a specific seeded row. Its main consumer is the generated API client collections, which use these values to build examples that need a *working* request.

## Key elements
- `SUBJECTS` (const, `as const`): an object with two entries, `admin` and `user`. Each holds `{ id, email, password }`.
  - `admin.id` comes from `SEED_ADMIN_ID`, and `user.id` from `SEED_USER_ID`.
  - Emails and passwords come from `seedCredentials.admin` and `seedCredentials.user`.

## Relationships
- **`scenarios/accounts.ts`**: the only import. `SEED_ADMIN_ID`, `SEED_USER_ID` and `seedCredentials` are re-exported here, not duplicated. That file is the single place where credentials must stay fixed against the paired frontend's `.env` copy. The seed passwords come from app config.
- **`scripts/contracts/client-collections-bundle.ts`** and **`tests/unit/scripts/contracts/client-collections-values.test.ts`**: graph neighbors of this file. The file's content doesn't show how either neighbor uses it.

## Notes
- Scope is deliberately limited to Core's two accounts.
  - A module's own pinned rows live beside its fixtures (`scenarios/product-ids.ts`).
  - Values the flows produce are minted at boot and recorded by the runner (`GET /__test/scenario`), so they can't be literals here.
- The collections that read `SUBJECTS` are loaded on demand, and the bundler must never reach `api.generated/`. This file therefore must not import anything generated. `.dependency-cruiser.bootstrap.cjs` guards that rule.
