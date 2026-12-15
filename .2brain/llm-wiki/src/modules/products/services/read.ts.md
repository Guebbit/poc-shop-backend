---
source: src/modules/products/services/read.ts
source_sha256: d606ddf5149745761646fe0228ac671ce530135b3b34aa5ef6e2d17c280e9233
context_sha256: a6e3e67d0a4a1619618ef6f0d1b0f2b52bf601441c885dffa9b491513430435c
generated_at: 2026-12-15T06:29:30.589649+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/services/read.ts

## Purpose
Single-product read paths for the products module. It builds the caller's read scope, fetches one product, and presents it as the wire shape in the request's language. For callers allowed to read translations, it also attaches every language's text. It exists so reads and write-route responses share one definition of "the product as this caller sees it".

## Key elements
- `callerScope(caller?)`: returns the filter for which products a caller may read, via `accessibleFilterFor(caller, 'Product')`. The filter is `{}` for an unrestricted caller and the published catalogue for everyone else. It takes `request.caller`, so sessions and API keys behave the same.
- `getById(id, scope?)`: returns the product resolved to the request's locale. It returns `undefined` for a falsy id, with no DB call, and `null` when nothing matches. It runs `presentProduct` first and then translation resolution.
- `getByIdForCaller(id, scope, context)`: backs `GET /products/:id`. It uses the read standing (`standingOnRead(callerScope, context.caller)`) and adds `translations`, `source` and `actions` as the caller is entitled to them. Its `undefined`/`null` behavior matches `getById`.
- `presentForCaller(product, caller?)`: presents an already-loaded document the same way, using `standingOn(caller)`, which is keyed to the caller's own keys. Write routes use it so a write's response body is the product's own read.
- Private helpers:
  - `resolveToLocale`: presents the document, then runs `applyTranslations('product', ...)`.
  - `presentWithStanding`: resolves the locale, then `withTranslations`, then `withActions`.
  - `withTranslations`: for callers who pass `canSeeTranslations`, adds `translations` (from `translationsOf`) and `source` (from `sourceOf`). It uses `carryVersion` to keep the version info on the new object.

## Relationships
- `../repository`: `productRepository` loads the document with the scope applied in the query.
- `@kernel/access/query` (`accessibleFilterFor`): produces the scope. Applying it in the read, not after, is explained there.
- `../presenter` (`presentProduct`): converts the document to the wire shape.
- `@kernel/translation` (`applyTranslations`): resolves the request's language.
- `./lookups` (`translationsOf`, `sourceOf`): supplies the other-language rows and the stored default-language text.
- `./translation-view` (`canSeeTranslations`): decides whether the caller gets translations.
- `./actions` (`standingOn`, `standingOnRead`, `withActions`) and `../domain/actions` (`ProductStanding` type): compute and attach the per-caller `actions` flags.
- `@infrastructure/persistence/versioning` (`carryVersion`): preserves the version when the translated copy is built.
- `../model` (`ProductDocument`) and `@types` (`Product`, `Caller`, `CallerContext`): types, with `@types` resolving to `src/types/index.ts`.

## Notes
- Presenting must come before translation resolution. Resolution is a plain-object overlay, so it would otherwise lose presenter-computed fields such as `available`, `id` and ISO dates.
- Top-level `title` and `description` always use the request's resolved language, even when `translations` is present. `source` holds the stored default text for editor forms.
- `getByIdForCaller` is separate from `getById` because most callers, such as unit tests and other services, have no `CallerContext`.
- `getByIdForCaller` does not report a product view. The response cache hides most reads, so Umami's pageview counts them.
- Reads use the read standing for the shared cache. Write responses use the caller's own keys, so they are never served from the shared cache.
- Unlike the `orders` and `users` `getById`, which return Mongoose documents, this `getById` returns the wire shape.
