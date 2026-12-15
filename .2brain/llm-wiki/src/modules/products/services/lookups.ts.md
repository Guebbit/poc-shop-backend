---
source: src/modules/products/services/lookups.ts
source_sha256: 3e2f607a1537c52e33670dadd67e734bef584d94bf857b4dcdbed1204231edb2
context_sha256: 367a127adc00b3d05ea6998f7f5bccbdb95d9a971278a0ae29b068ececf073ec
generated_at: 2026-12-14T13:53:22.507735+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/services/lookups.ts

## Purpose
The products module's read and cache "door" for sibling modules (`inventory`, `orders`, `cart`, `wishlist`, sitemap). Other modules call these functions instead of reaching into the products collection themselves. The file wraps `productRepository` reads and assembles translated product names and text.

## Key elements
- `findByIdRaw(productId)`: returns the plain, untransformed product document.
- `findByIdRawScoped(productId, scope)`: does the same, limited to rows the caller may read (`callerScope`). A hidden or removed product comes back `null`, the same as a missing one.
- `isLive(productId)`: true if the product exists and has no `deletedAt`. A late `product.deleted` handler uses it to check whether the product was restored.
- `findPublicById(productId)`: returns the publicly visible product, or `null`.
- `findManyByIds(ids)`: one round trip for many products, plain and untransformed. It is not capped like `findAll`, and a malformed id rejects the promise.
- `countPublic(ids, { excludePreorders })`: counts how many of `ids` are publicly visible. It uses `productRepository.publicScope()` and converts ids with `toObjectId`. It returns 0 for an empty list without querying. With `excludePreorders`, it filters out products with a future `releaseDate` that are not `purchasable: false`.
- `sourceOf(product)`: the product's own title, plus its description if set. This is the default-language text.
- `translationsOf(product)`: title and description for every non-default language, drafts included, as locale → fields. It is meant for the editor's admin read and uses `readAllTranslations`.
- `titlesOf(product)`: locale → title for the languages the shop serves (via `readServedTranslations`), plus the default. Draft-language titles are never included. The default locale (`getFallbackLocale()`) is written last, so a translation row can't shadow it. Rows that have no `title` are skipped.
- `titlesById(productId)`: `titlesOf` for an id, including soft-deleted products. It returns `{}` if the product doesn't exist.
- `listPublicPage(page, pageSize)`: one page of `ListedProduct` (id and last-change date) for a sitemap. The page number is 1-based.
- `countListed()`: the number of public products, used to size sitemap pages.

## Relationships
- `../repository`: every read goes through `productRepository` (`findByIdRaw`, `findByIdRawScoped`, `findPublicById`, `findByIds`, `findById`, `count`, `publicScope`, `listedPage`). `ListedProduct` is also imported from there.
- `../model`: supplies the `ProductDocument` type, which `NamedProduct` narrows.
- `@kernel/translation`: `readAllTranslations` and `readServedTranslations` supply the translation rows.
- `@infrastructure/i18n`: `getFallbackLocale` supplies the default locale.
- `@infrastructure/persistence/create-repository`: `toObjectId` converts ids in `countPublic`.
- `@types`: `ProductTranslationFields` is the wire shape for translated text.
- `sitemap.ts`: uses `listPublicPage` and `countListed`, as the doc comments describe.
- Sibling services (`read.ts`, `remove.ts`, `index.ts`): `index.ts` presumably re-exports this file. The doc comments mention `getById` as the reason for the raw reads.

## Notes
- The raw reads skip the scoped, transformed shape that `getById` returns. Use the `Scoped` variant when the caller's visibility matters.
- `titlesOf` is meant for messages that outlive the product. The names are copied in so the product never has to be looked up again.
- `toProductTranslations` uses `'description' in fields` because a row can omit the key even though `TranslationFields` types every key as a `string`.
- The `excludePreorders` filter mirrors the `isPreorder` rule, written as a query.
