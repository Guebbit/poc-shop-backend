---
source: src/infrastructure/persistence/revision-plugin.ts
source_sha256: e81659470f8813eebbc029329712821f4b0e1914cb8194005080450e3b9826b3
context_sha256: afde71440ae88094f3c3ebd0c6bf17510764b82629f312ec82976af2169a7a60
generated_at: 2026-12-14T11:12:59.740822+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/revision-plugin.ts

## Purpose
Mongoose plugin that gives a schema an `editRevision` integer counter, which is the row's version. The `ETag` is derived from it and `If-Match` is compared against it. The counter moves by an atomic `$inc` on every edit. A counter is used instead of `updatedAt` because RFC 9110 §8.8.1 wants a strong validator to change on every change, and two edits in the same millisecond share a timestamp but not a counter.

## Key elements
- `EDIT_REVISION` (`'editRevision'`): the path holding the counter. It is not named `revision`, because another module already owns a wire field with that name.
- `revisionPlugin(schema)`: the exported plugin. It does three things:
  - It sets the schema's `versionKey` to `editRevision`, which replaces `__v`.
  - It adds a `pre('save')` hook. For a non-new document with a modified `updatedAt`, the hook calls `flagIncrement`.
  - It adds a pre hook on `updateOne`, `updateMany` and `findOneAndUpdate` that runs `incrementOnUpdate`.
- `flagIncrement(document)`: sets Mongoose's `VERSION_INC` bit in the document's private version field. The save then sends `$inc` on the version key without a version filter. It throws if Mongoose no longer keeps the flag there.
- `incrementOnUpdate`: adds the increment to a query update only if `stampsUpdatedAt` finds an `updatedAt` in a `$set`.
  - For an operator update it merges `$inc: { editRevision: 1 }`.
  - For a pipeline update it appends a `$set` stage that computes `$add: [$ifNull(field, 0), 1]`.
- `stampsUpdatedAt(update)`: checks every stage or object for a `$set` containing `updatedAt`.
- `VERSION_INC`: read from `Document` with `Reflect.get`, so a Mongoose renumbering cannot silently change its meaning.

## Relationships
- The model files for locales, notes, orders, products, users and webhooks are the likely consumers that apply the plugin. Only the file list shows this; the plugin's source does not name them.
- `tests/integration/persistence/revision.test.ts` is the guard for the private Mongoose version flag. It is meant to fail loudly if a Mongoose upgrade moves the flag.
- `serialize.ts`, `translatable-columns.ts` and `versioning.ts` are persistence neighbors. `versioning.ts` presumably builds on the counter. This file does not import any of them.
- `src/modules/locales/controllers/update-locale-entries.ts` and `src/modules/locales/services/entries.ts` in the locales module, and `tests/unit/app/process-boot.test.ts`, are graph neighbors. This file shows no direct interaction with them.

## Notes
- The rule is that the counter moves wherever `updatedAt` moves. Writes that pass `timestamps: false` (stock mirror, digest, session tokens, password change) get no `updatedAt` stamp and so no increment.
- An edit that changes nothing on the row stamps `updatedAt` by hand, and that also moves the counter.
- The plugin must be applied to a schema with `timestamps: true`, after the schema is constructed. Mongoose's timestamps hook has to run first, because the plugin reads its result to tell an edit from bookkeeping.
- The `timestamps` option is not read from the query options, because Mongoose keeps that flag private to the query.
- Document-level `updateOne` and `deleteOne` are not hooked. Only the Model and Query forms are.
- `Document#increment()` is not used. It would also add a version filter, so a save would fail when the row moved, and "no `If-Match`, last writer wins" would turn into an error.
