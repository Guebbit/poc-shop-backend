---
source: src/modules/account/model.ts
source_sha256: 58decf841ada62a38611c01842edae714125144a413e6df82f5a6dd53670b364
context_sha256: a7675879bf469a9c69fa5ae5a5e8093ba3258dbbf04e092aa8a451c0b505617d
generated_at: 2026-12-14T11:31:51.914601+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/model.ts

## Purpose
Defines the Mongoose documents, schemas, indexes and compiled models for the four collections the account module owns: `accountexports`, `sessions`, `verificationtokens` and `erasureledgers`. Queries are not here; they live in `./repository`. The rows are never sent to the wire as-is. The contract's shapes are built from them by hand, and token digests are stripped from `toJSON`.

## Key elements
- **`EXPORT_STATUSES`**: the values of `AccountExportStatus` (from `@types`). A row is `building` until the worker settles it, then it takes one of the other two.
- **`AccountExportDocument` / `accountExportSchema` / `accountExportModel`**: one data-export request per account. It holds `userId`, `status`, `file` (name in the export store, the row id plus `.json`), `createdAt` and `expiresAt`.
  - `userId` is `unique`, so only one live export per account can exist.
  - `timestamps` is off.
  - An index on `expiresAt` serves the reaper.
- **`SessionDocument` / `sessionSchema` / `sessionModel`**: a row means different things by `mode`.
  - In `jwt` mode it is one row per refresh token. Rotation adds a successor row with the same `familyId` and stamps the old row `supersededAt`.
  - In `cookie` mode it is one row per session.
  - Fields are `tokenHash` (unique), `familyId`, `authTime`, `amr`, `remember`, `startedAt`, `lastUsedAt`, `expiresAt`, `purgeAt` and `device`.
  - `tokenHash` is omitted from serialization.
  - A TTL index on `purgeAt` (`expireAfterSeconds: 0`) lets the database delete each row at its own date.
  - A compound index on `{ userId, familyId }` supports listing, revoking and logout everywhere.
- **`VerificationTokenDocument` / `verificationTokenSchema` / `verificationTokenModel`**: a one-time link or challenge in flight. Spending it deletes the row.
  - `type` is restricted to `VERIFICATION_TOKEN_TYPES`.
  - It has a unique `tokenHash` (omitted from serialization), `sentAt`, `expiresAt` and an optional `amr` for MFA challenges.
  - A TTL index on `expiresAt` deletes expired rows.
  - A partial unique index on `{ userId, type }` applies only to `ONE_LIVE_TOKEN_TYPES`.
- **`ERASURE_LEDGER_KINDS` / `ErasureLedgerKind`**: `'erased' | 'scheduled' | 'canceled'`.
- **`ErasureLedgerDocument` / `erasureLedgerSchema` / `erasureLedgerModel`**: a record that an account was erased, scheduled for deletion or had a deletion canceled.
  - It stores only `userId`, `kind`, `at`, an optional `purgeAt` and `expiresAt`.
  - It deliberately holds no content data (no email, IP or user agent).
  - It has a unique index on `{ userId, kind }`, an index on `at` and a TTL index on `expiresAt`.
- **`AccountExportModel`, `SessionModel`, `VerificationTokenModel`, `ErasureLedgerModel`**: type aliases for `Model<...Document>`.

## Relationships
- **`src/infrastructure/persistence/serialize.ts`**: `applySerialization(schema, { omit: ['tokenHash'] })` is applied to the session and verification-token schemas.
- **`src/modules/account/token-types.ts`**: supplies `VERIFICATION_TOKEN_TYPES`, `ONE_LIVE_TOKEN_TYPES` and the `VerificationTokenType` type.
- **`src/modules/account/session-mode.ts`**: supplies `SESSION_MODES` and the `SessionMode` type for the session `mode` field.
- **`src/types/index.ts`** (`@types`): supplies the `AccountExportStatus` enum.
- **`src/modules/account/repository.ts`**: queries these models.
- **`src/modules/account/services/erasure-ledger.ts`**: works with the erasure ledger. The model file only references it in the `ops:reapply-erasures` index comment.
- **`src/modules/account/index.ts`**: the module's barrel file, listed as a graph neighbour of this file.
- **Tests**: `src/modules/account/tests/factories.ts`, the unit schema tests (`auth-schemas`, `schema-contract`), the integration tests (`auth-storage`, `erasure-ledger`, `export`, `idle-timeout`) and the `reauth` contract test exercise these models and schemas.

## Notes
- Expiry is per-row. TTL indexes use `expireAfterSeconds: 0` against each row's own date (`purgeAt` or `expiresAt`), so changing a lifetime or retention setting never rebuilds an index.
- The Mongo TTL monitor can lag by up to a minute, so reads must still check `expiresAt`.
- `timestamps` is disabled on every schema, because the date fields are set deliberately.
- `jwt` and `cookie` rows share one collection. A row of the other mode is never listed or honoured, and `amr`, `remember` and `device` apply to cookie mode only.
- `familyId` is the session's external identity. It stays stable across rotation, and `startedAt` is copied to each successor.
- `erasureledgers.userId` is not a `ref`, because the user document is gone once a row says `erased`. A repeat event moves `at` instead of adding a row.
- `scheduled` ledger rows store `purgeAt` explicitly, so a later change to the grace setting cannot move a date already promised.
