---
source: tests/cross-cutting/credential-fields.test.ts
generated_at: 2026-12-14T15:24:46.340883+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/credential-fields.test.ts

## Purpose
A cross-cutting Jest test that checks no credential-shaped property survives `toJSON()` on any registered Mongoose model. It guards against a new schema field (e.g. a password hash or token digest) being added without the matching `omit` entry in the model's serializer transform. It needs no database: documents are constructed and serialized in memory.

## Key elements
- `CREDENTIAL_SHAPE`: case-insensitive regex (`password|token|secret|salt|apikey|api_key|credential|privatekey|otp`). It matches by shape rather than a fixed field list, so it catches fields nobody has added yet.
- `PUBLISHABLE`: allowlist of `{ model, key, because }` exemptions for serialized keys that look sensitive but are safe. Current entries are `WebhookSubscription.secretIds`, `WebhookSubscription.retiringSecrets` and `AuditLog.actorCredentialId`.
- `registerAllModels()`: reads each directory under `MODULES_ROOT`. If it has a `model.ts`, it loads it with `jest.requireActual`, so `mongoose.models` becomes the full catalogue. New modules are picked up with no edits.
- `subSchema(type)`: returns the sub-schema of a subdocument path, or `undefined`.
- `sensitivePaths(schema)`: lists credential-shaped path names, including one level of subdocument children.
- `secretValues(schema)`: builds a value map that sets only the credential-shaped paths to `'SENSITIVE'`. Subdocument paths get a one-element array.
- `keysWithin(value, prefix)`: returns every key at every depth of a serialized payload as dotted paths, descending through arrays.
- `isPublishable(model, key)`: looks a key up in `PUBLISHABLE`.
- Tests:
  - **Canary**: expects at least 8 models and at least 1 model with a credential-shaped path, so the sweep can't pass vacuously.
  - **Main sweep**: builds a document per model, calls `toJSON()`, and fails on any non-exempt key whose last segment matches `CREDENTIAL_SHAPE`.
  - **Stale exemptions**: fails if a `PUBLISHABLE` entry names a model that no longer exists.
  - **Reasons**: fails if an exemption's `because` is shorter than 20 characters after trimming.

## Relationships
- Imports `MODULES_ROOT` from `@tests/paths`, which the neighbor `tests/support/paths.ts` provides. It is the root directory scanned for each module's `model.ts`.

## Notes
- `select: false` doesn't count as protection here. The test exercises the serialization transform on a document that already holds the value.
- Only credential-shaped paths are populated. Other fields stay at their defaults, so a field absent from the output can't read as a false pass.
- Exemptions are meant to be rare and reviewed. Each needs a stated reason, and a stale one fails the test.
- The stale check only verifies that the model exists. It doesn't check that the exempted key still does.
- Sub-schema detection checks for a `schema` property on the path type, because `SchemaType` doesn't expose it publicly.
- `jest.requireActual` is used because a bare `require` is banned repo-wide, and because the real schema is needed for its transform to mean anything.
