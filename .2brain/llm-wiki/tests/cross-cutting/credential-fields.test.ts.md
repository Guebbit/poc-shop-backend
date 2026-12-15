---
source: tests/cross-cutting/credential-fields.test.ts
source_sha256: 55213e8825d71dfaf4b1c842bdd0cad14bcd563b16d89b61482b6273f92bb02c
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-15T06:37:51.548959+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/credential-fields.test.ts

## Purpose
A Jest sweep that checks that no credential-shaped field survives `toJSON()` on any registered Mongoose model. Hiding secrets relies on hand-maintained `omit` lists in each model's transform. A new schema field can be added without a matching `omit` entry. The test builds each model with its secret-looking paths filled in and asserts that none of those keys appear in the serialized output. It needs no database connection.

## Key elements
- `CREDENTIAL_SHAPE`: a case-insensitive regex (`password|token|secret|salt|apikey|api_key|credential|privatekey|otp`). It matches on the shape of a name rather than a list of known fields, so it catches fields nobody has added yet.
- `PUBLISHABLE`: an allowlist of `{ model, key, because }` exemptions for names that look sensitive but are safe to publish. It currently holds `WebhookSubscription.secretIds`, `WebhookSubscription.retiringSecrets` and `AuditLog.actorCredentialId`. Each entry carries a written reason.
- `registerAllModels()`: reads every directory under `MODULES_ROOT` and loads its model file with `jest.requireActual`. This fills `mongoose.models` without a hard-coded import list.
- `subSchema(type)`: returns a path's sub-schema when the path is a subdocument or document array, and `undefined` otherwise.
- `sensitivePaths(schema)`: lists credential-shaped paths, including one level of subdocument paths.
- `secretValues(schema)`: builds a values object that sets only the credential-shaped paths to `'SENSITIVE'`. Subdocument secrets go in a one-element array. Everything else keeps its defaults.
- `keysWithin(value)`: flattens every key at every depth of a payload into dotted paths.
- `isPublishable(model, key)`: checks a model and key against `PUBLISHABLE`.

Tests:
- **Canary:** expects at least 8 registered models and at least 1 model with a credential-shaped path. This stops the sweep from passing over nothing.
- **Main sweep:** constructs each model with secret values, calls `toJSON()`, and collects any key whose last segment matches the regex and isn't exempt. It expects the leak list to be empty.
- **Stale exemptions:** every `PUBLISHABLE` model must still exist in `mongoose.models`.
- **Reasons:** every `because` text must be at least 20 characters after trimming.

## Relationships
- Imports `MODULES_ROOT` from `@tests/paths`, which is `tests/support/paths.ts`. That path is the module directory that `registerAllModels` scans for each module's model file.

## Notes
- A leak is judged by the key's last segment, so a nested key such as `parent.child.token` is caught by its own name.
- Only credential-shaped paths are populated. A field left undefined would be absent from the output for the wrong reason and would read as a pass.
- `select: false` is deliberately not relied on. It is a query default and does nothing for a document that already holds the value.
- The code comment says `PUBLISHABLE` is "empty today", but the array has three entries. Treat the entries as authoritative.
- New exemptions need a real reason and a reviewer, because each one weakens the rule.
- A module is only swept if it has a `model.ts` file directly in its directory.
