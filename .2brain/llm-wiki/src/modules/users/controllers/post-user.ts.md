---
source: src/modules/users/controllers/post-user.ts
source_sha256: 4bdec9d14f87fa7a11af77479623bb3cd12a3a0c9cf0fb50ce3092902aa5cb6d
context_sha256: 5ba952a359ecb88dbee2fef4797f9a0dc9f738304c06b603662dd259610caa59
generated_at: 2026-12-14T14:34:35.361504+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/controllers/post-user.ts

## Purpose
Express controller for `POST /users` (staff create). It validates the request body against the contract schema, creates the user through the user service (optionally with an uploaded image), and replies with a `201` carrying the new `User` contract. The update half lives in `update-user.ts`.

## Key elements
- **`createUser(request, response)`**: the only export. The body type is `CreateUserRequest | CreateUserRequestMultipart | undefined`, because Express 5 leaves `request.body` undefined when no parser matched and multer does not fill it in for non-multipart bodies.
  1. **Validate.** `parseBody` is called with `CreateUserBody` extended with `wellFormedLocale(CreateUserBody.shape.locale)`. Its input is `readInput(request, { surface: 'create', booleans: ['active'] })`, which decodes multipart string booleans. If validation fails, `parseBody` has already sent a 422 and the controller returns.
  2. **Write.** `writeWithUploadedImage(request, undefined, image => userService.create({ ...body, role, active, ...image }, callerContextOf(request)))` merges the server-decided image fields in only after validation. The helper claims the upload when the write succeeds.
  3. **Failure.** If `result.success` is false, it calls `rejectResponse(response, result.status, result.errors)`.
  4. **Success.** `userService.toUserContract(result.data, caller)` builds the response, then `answerAsResource` and `createdResponse<User>` are called with location `/users/<id>`.
  5. **Errors.** Any thrown error goes to `rejectDatabaseError(response, 'createUser', error)`.

## Relationships
- **`../services` (`userService`)**: `create` performs the write. `toUserContract` projects the document into the `User` contract.
- **`@infrastructure/http/controller`**: provides `parseBody` for schema validation and the 422 response.
- **`@infrastructure/http/request`**: provides `readInput` and `callerContextOf`.
- **`@infrastructure/http/uploads`**: provides `writeWithUploadedImage`, which wraps the write and handles the uploaded image.
- **`@infrastructure/http/response`**: provides `rejectResponse` and `createdResponse`.
- **`@infrastructure/http/preconditions`**: provides `answerAsResource`, which sets the new user's tag and resource location.
- **`@infrastructure/http/errors`**: provides `rejectDatabaseError`.
- **`@infrastructure/http/schemas`**: provides `wellFormedLocale`.
- **`@types`**: supplies the request types and the `User` type.
- **`src/modules/users/routes.ts`**: mounts this controller. The route wiring itself is not visible in this file.

## Notes
- Only the parsed output of the strict schema reaches `create`. Undeclared keys are rejected with 422, so operators cannot set `verifiedAt`, `analyticsConsent` or an unencrypted `phone`.
- `toUserContract` picks only the contract's fields, so the hashed password and tokens never reach the JSON response. The role comes from the membership just written, not from the document.
- On a 422 from `parseBody`, the response close hook deletes the upload.
- The logger neighbor is not used directly in this file.
