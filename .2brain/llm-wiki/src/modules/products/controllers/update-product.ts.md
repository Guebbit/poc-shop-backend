---
source: src/modules/products/controllers/update-product.ts
source_sha256: 413b14c917deee18ac3f5600c47967826cd592f407d4519fb502803792e08474
context_sha256: 4965f0ce10776b242c43c84f03f6bb257ff527ff4b96b39473b8e677d235ab6d
generated_at: 2026-12-14T13:50:04.872258+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/controllers/update-product.ts

## Purpose
Defines the HTTP controllers for `PUT /products/:id` (replace) and `PATCH /products/:id` (merge). Both are built with the shared `createUpdateController` factory and delegate the product write and its translation rows to `productService.updateById`. That service call already handles the 404 check and the audit emit. The two verbs differ only in what an omitted field means.

## Key elements
- **`replaceProduct`** (PUT) and **`updateProduct`** (PATCH): exports destructured from `createUpdateController({...})`.
  - A PUT clears omitted clearable fields (`taxClass`, `rateType`, `sku`, `weight`). It never clears the image, because an upload owns that. It also deletes every stored locale that its `translations` leaves out.
  - A PATCH leaves omitted fields and locales alone.
- **Validation**: PUT uses `productService.zodProductReplaceSchema` and PATCH uses `productService.zodProductUpdateSchema`. These add the release-date and price rules on top of the generated body schemas. A bad write returns 422 with a field-named message from this one validation point.
- **`input`**: lists the fields that arrive as strings in a multipart body, so `readInput` can decode them before validation. This lets one JSON-shaped schema cover both content types.
  - booleans: `active`, `purchasable`, `allowBackorder`, `requiresShipping`, `noWithdrawal`
  - numbers: `weight`
  - string arrays: `categories`, `tags`
  - JSON fields: `translations`
- **`update`**: wraps `productService.updateById(id, changes, callerContextOf(request), image)` in `writeWithUploadedImage(request, changes.imageUrl, ...)`.
- **`keptWhenOmitted: ['imageUrl']`**: a PUT that omits the image keeps it, because a client cannot send the current image back.
- **`completeReplace`**: used for PUT only. It calls `productService.clearOmittedLocales(id, changes)` so omitted locales become `null` deletes.
- **`present`**: formats the result with `productService.presentForCaller(product, request.caller)`.
- **Factory options** `versioned: true`, `entity: 'productById'` and `notFoundKey: 'products.not-found'` are passed straight to the factory.

## Relationships
- `@infrastructure/surfaces/create-update-controller`: supplies the `createUpdateController` factory that this file configures.
- `@infrastructure/http/request`: provides `callerContextOf`, which builds the caller context passed to `updateById`.
- `@infrastructure/http/uploads`: provides `writeWithUploadedImage`, which handles the uploaded image and passes it to `updateById` as the image extras argument.
- `../services` (`productService`): supplies the schemas, `updateById`, `clearOmittedLocales` and `presentForCaller`.
- `src/modules/products/routes.ts`: the routes file for the products module. It is the likely place these controllers are mounted, but this file does not show that.

## Notes
- `imageUrl` in the body can only be `null`. The real image fields are decided server-side and passed past the factory's validation as `updateById`'s `imageExtras` parameter.
- `imageUpload` is outside the schema. `readUploadedImage`, called inside `writeWithUploadedImage`, reads it.
