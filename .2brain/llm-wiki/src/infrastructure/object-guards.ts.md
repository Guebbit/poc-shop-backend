---
source: src/infrastructure/object-guards.ts
source_sha256: 7efb36d28d7594da9dbc594b9ecd33b1af98924c89d9342a0b73039edc00b94a
context_sha256: 420e634640e949019880ee8f6b61ea6daf4723c5cd99967d3300dcb301d8f3cf
generated_at: 2026-12-14T11:07:49.616252+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/object-guards.ts

## Purpose
Small, generic value guards and object helpers that have no better home. Unrelated call sites (i18n dictionary merging, locale key trees, HTTP request bodies, test factories) would otherwise each hand-write the same helper.

## Key elements
- `isPlainObject(value)`: type guard narrowing `unknown` to `Record<string, unknown>`. It is true for objects but not for `null` or arrays, which callers treat as leaves rather than nodes to descend into or index.
- `stripUndefined(source)`: returns a copy of the object without keys whose value is `undefined`, typed as `T`. It is deliberately not named `compact`, to avoid confusion with lodash's array-only, falsy-dropping function.
- `fillOmittedWithNull(body, fields)`: returns a copy of `body` in which every name in `fields` that is absent is set to `null`. The write side reads an explicit `null` as "clear", so this turns a PUT body into the equivalent full change-set a PATCH could have sent (RFC 9110 §9.3.4). It is used for a PUT body and for a PUT translation entry.

## Relationships
The neighbor list gives no per-file detail, so only the usages the file's own comments state are listed:
- `src/infrastructure/http/request.ts`: `readInput` uses `stripUndefined` so a `||`-merged request does not pass explicit `undefined`s into a Mongoose filter.
- Test factories (such as `src/modules/addresses/factories.ts` and `src/modules/locales/factories.ts`) are the kind of caller the comments describe for `stripUndefined`. The comments name no specific factory files.
- The comments name i18n dictionary merging, locale key trees, and PUT bodies and translation entries as consumers. The locale services (`src/modules/locales/services/keys.ts`, `src/modules/locales/services/translations.ts`), `src/infrastructure/i18n/catalog.ts`, and `src/infrastructure/surfaces/create-update-controller.ts` are plausible fits, but the file does not name them.

## Notes
- `stripUndefined` exists mainly to stop `{ title: undefined }` spread over a default from overriding it, which would shadow the model's own `default:`.
- `stripUndefined` is shallow and does not recurse. Its `as T` cast restores the type that `Object.fromEntries` widens away.
- `fillOmittedWithNull` only checks `field in filled`. A field present with value `undefined` is therefore not replaced with `null`.
