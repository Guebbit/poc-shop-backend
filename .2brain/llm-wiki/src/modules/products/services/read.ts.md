---
source: src/modules/products/services/read.ts
generated_at: 2026-12-14T13:53:38.490309+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/services/read.ts

## Purpose
Single-product read paths for the products module. It builds the caller's read scope, fetches one product, presents it in the wire shape, resolves it to the request's language, and (for permitted callers) attaches every translation, the source text, and action flags.

## Key elements
- `callerScope(caller?)`: returns the filter of products the caller may read, via `accessibleFilterFor(caller, 'Product')`. `{}` means unrestricted. Everyone else gets the published catalogue. It takes `request.caller`, so sessions and API keys behave the same.
- `getById(id, scope?)`: fetches a product by id with the scope applied and returns it resolved to the request locale. It returns `undefined` for a falsy id, without touching the DB, and `null` when nothing matches. Its result is the wire shape, not a hydrated document.
- `getByIdForCaller(id, scope, context)`: backs `GET /products/:id`. It does the same lookup, then presents the product with the caller's translations and actions. It uses the read standing (`standingOnRead(callerScope, context.caller)`), so the result is safe for the shared cache.
- `presentForCaller(product, caller?)`: presents an already-loaded document the way the GET route would. It uses `standingOn(caller)`, which is the caller's own keys, so write routes can return it. A missing caller sees no translations.
- `resolveToLocale` (private): runs `presentProduct`, then `applyTranslations('product', ...)`.
- `presentWithStanding` (private): `resolveToLocale`, then `withTranslations`, then `withActions(visible, standing)`.
- `withTranslations` (private): if `canSeeTranslations(caller)`, adds `translations` and `source` and keeps the version via `carryVersion`. Otherwise it returns the resolved product unchanged.

## Relationships
- **`../repository`**: `productRepository.findByIdScoped(id, scope)` is the only data access. The repository is called with the id and scope.
- **`../presenter`**: `presentProduct` converts the document to the wire shape.
- **`@kernel/translation`**: `applyTranslations` resolves the product to the request's language.
- **`@kernel/access/query`**: `accessibleFilterFor` supplies the scope.
- **`./lookups`**: `translationsOf` and `sourceOf` supply the translation rows and the stored default-language text.
- **`./translation-view`**: `canSeeTranslations` gates who gets `translations` and `source`. The doc comments tie this to the `read:Translation` permission.
- **`./actions`** and **`../domain/actions`**: `standingOn`, `standingOnRead` and `withActions` attach action flags. `ProductStanding` is the standing type.
- **`@infrastructure/persistence/versioning`**: `carryVersion` carries the version over to the extended object.
- **`../model`** and **`@types`**: `ProductDocument`, `Product`, `Caller` and `CallerContext`.
- `./index` and `./search` are graph neighbors, but this file doesn't use them. Nothing here references them.

## Notes
- Order matters: `presentProduct` must run before translation resolution. Resolution is a plain-object overlay and would lose presenter-computed fields (`available`, `_id` to `id`, ISO dates).
- Top-level `title` and `description` stay in the request's language even when `translations` is present. `source` holds the stored default-language text.
- `getByIdForCaller` is kept separate from `getById` because many callers (tests, other services) have no `CallerContext`.
- Reads don't report product views. The doc comment says the response cache hides most reads, so Umami's pageview counts them.
- Per its doc comments, `orders` and `users` `getById` return Mongoose documents, unlike this one.
