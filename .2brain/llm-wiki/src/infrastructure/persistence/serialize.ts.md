---
source: src/infrastructure/persistence/serialize.ts
source_sha256: 6976b5e021fda2dbc864f8b7ef3b7b5c2cff929b2ac26dcce52ded4158600cca
context_sha256: 6786a0f7a44db6145438a60a827b4b49ffc5f821de8fa8f0094f5afd876c956c
generated_at: 2026-12-14T11:13:36.682260+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/serialize.ts

## Purpose
Single place where a stored document becomes its wire payload: `_id` is renamed to `id`, `__v` is dropped, and only what `openapi.yaml` declares is exposed. It serves two paths with one function: Mongoose `toJSON` (which already handles `id` and `__v`) and the `.lean()`/`.aggregate()` path, which returns raw BSON and needs all the steps applied by hand.

## Key elements
- **`applySerialization(schema, options?)`**: builds a model's transform, registers it as the schema's `toJSON` option, and returns the transform so the model can export it for the lean/aggregate path. It is deliberately not a `schema.plugin()`, because a plugin's return value is discarded.
- **`SerializeTransform`**: type for a function that mutates a plain object into its wire shape and returns it.
- **`SerializeOptions`**:
  - `dropId`: deletes `_id` instead of renaming it. Meant for collections with no addressable endpoint, such as the audit trail.
  - `omit`: top-level keys to strip, such as secrets or fields the contract leaves out.
  - `after`: a hook for model-specific work (nested normalization, derived fields, formats).
  - `virtuals`: whether `toJSON` includes virtuals. Defaults to `true`.
  - `currency`: picks the currency used to pad money fields. Defaults to the document's own `currency`.
- **Transform order**:
  1. Rename or drop `_id`.
  2. Delete `__v`.
  3. `stringifyDecimals`.
  4. `carryVersion`, then delete the `EDIT_REVISION` property.
  5. Strip the `omit` keys.
  6. Run `after`.
  7. `padMoneyPaths`, only if the schema has money paths and the currency resolves to a string.
- **`textifyDatesAndIds`** (internal): recursively converts `Date`s to ISO text and `ObjectId`s to hex text, in place. It detects dates with `util.types.isDate`, so dates from another realm still match. It detects ObjectIds by their `_bsontype` tag. It skips non-plain objects such as Buffers.
- **`SerializableSchema`** (internal): structural type that needs only `set('toJSON', …)` plus the money-walkable shape, because `Schema`'s generics can't be used as a parameter type here.

## Relationships
- **`money-field.ts`**: supplies `moneyPathsOf`, `padMoneyPaths`, `stringifyDecimals` and the `MoneyWalkableSchema` type. Money fields are discovered from the schema, then padded last.
- **`versioning.ts`**: `carryVersion` keeps the version beside the serialized object so controllers can derive the `ETag`.
- **`revision-plugin.ts`**: `EDIT_REVISION` is the edit counter. The `toJSON` transform copies it from the document onto the serialized object before running the shared transform, which then removes it from the wire shape.
- **`create-repository.ts`**: its `normalize` is the lean/aggregate caller that applies the exported transform to raw BSON.
- **Model files** (`account`, `addresses`, `api-keys`, `audit-logs`, `cart`, `delivery`, `inventory`, `locales`, `notes`): each model's `model.ts` calls `applySerialization` on its schema and exports the returned transform. The comments identify audit logs as the `dropId` case.
- **`src/infrastructure/persistence/job-store.ts`, `src/kernel/outbox.ts`**: listed as graph neighbors, but this file shows no direct interaction with them.

## Notes
- `textifyDatesAndIds` runs only in the `toJSON` path, after the model's `after` step, because `after` may still need real `Date`s (for example to compute a business day). The lean/list path keeps `Date` objects, since its readers call `getTime()` on them.
- Money padding runs last so `after` sees exact decimal text and nothing it adds escapes the currency's decimal places.
- `versionKey: false` removes `__v` from the `toJSON` output before the transform runs. The `EDIT_REVISION` value is read from the document and reattached so `carryVersion` can still use it.
