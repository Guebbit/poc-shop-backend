---
source: src/modules/products/controllers/post-product.ts
source_sha256: a97f86b1428429633636648b92e72406afa3c7587d3ae7a75eef4f9fd0519f20
context_sha256: 981e205a7fbfa72226763006a40df75f8334564ce0d7e4b4f0112af630037c6d
generated_at: 2026-12-14T13:49:56.680373+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/controllers/post-product.ts

## Purpose
Express controller for the admin `POST /products` endpoint. It decodes the request (JSON or multipart with an optional image upload), validates the body, and passes it to `productService.create`, which writes the product and all its translations in one operation. It responds with `201 Created` and a `Location` header.

## Key elements
- **`createProduct(request, response)`** is the only export. It runs these steps:
  1. **Decode input.** `readInput(request, { surface: 'create', ... })` decodes the fields below.
     - Booleans: `active`, `purchasable`, `allowBackorder`, `requiresShipping`, `noWithdrawal`.
     - Number: `weight`.
     - String arrays: `categories`, `tags`.
     - JSON field: `translations`. This is a JSON object on an `application/json` body but a JSON-encoded string on multipart, because multipart parts carry only strings.
  2. **Validate.** `parseBody(productService.zodProductCreateSchema, {...request.body, ...decoded}, response)` validates the merged body. If validation fails, `parseBody` has already sent a 422, so the controller returns.
  3. **Write.** `writeWithUploadedImage(request, undefined, image => productService.create(body, callerContextOf(request), image))` performs the write.
  4. **Refusal.** If `result.success` is false, it calls `rejectResponse(response, result.status, result.errors)`.
  5. **Success.** It calls `productService.presentForCaller(result.data, request.caller)`, then `answerAsResource(response, product, '/products/<id>')`, then `createdResponse<Product>(...)`.
  6. **Errors.** Any thrown error goes to `rejectDatabaseError(response, 'createProduct', error)`.

## Relationships
- **`../services`**: provides `productService` (`zodProductCreateSchema`, `create`, `presentForCaller`).
- **`@infrastructure/http/request`**: `readInput` decodes the request fields and `callerContextOf` builds the caller context.
- **`@infrastructure/http/controller`**: `parseBody` validates the body against the Zod schema and answers 422 on failure.
- **`@infrastructure/http/uploads`**: `writeWithUploadedImage` supplies the server-decided image fields and claims the upload on success.
- **`@infrastructure/http/response`**: `rejectResponse` and `createdResponse` send the error and 201 responses.
- **`@infrastructure/http/preconditions`**: `answerAsResource` sets the new product's tag and its resource location.
- **`@infrastructure/http/errors`**: `rejectDatabaseError` maps thrown errors to responses.
- **`@types`**: supplies `CreateProductRequest`, `CreateProductRequestMultipart` and `Product`.
- **`src/modules/products/routes.ts`**: presumably mounts this handler on `POST /products`. The file itself doesn't show the mount.
- **`src/infrastructure/adapters/logger.ts`**: it isn't imported here, so there is no visible direct interaction.

## Notes
- The image fields are never read from the validated body. The upload helper supplies them, so a client can't set them through the body.
- The upload is deleted by the upload middleware's close hook after a 422, a refusal or an error response. It is only claimed when the write succeeds.
- The success-path `Location` is `/products/${product.id}`.
