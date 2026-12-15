---
source: src/modules/locales/controllers/post-locale.ts
source_sha256: 84b98b86a7300836ba4207adb382b1c5ea7f30c1447fa54e6f46bb374c7eec27
context_sha256: 5e9bb3e37a382a138c7c3b0c3868a178f34c764c1800705fd24a370b994fdc76
generated_at: 2026-12-14T12:51:58.792521+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/controllers/post-locale.ts

## Purpose
Express controller for `POST /locales` (admin). It registers a new language in the dynamic locale tier. Once created, the language is served immediately: the next request is negotiated against the updated list, and translated text and search follow. The API's own messages fall back to the default language until a dictionary file is deployed for it. Editing and removal live in `./update-locale.ts` and `./delete-locale.ts`.

## Key elements
- **`createLocale(request, response)`**: the only export, the request handler. Its flow:
  1. Validates the body with `parseBody` against `CreateLocaleBody` (from `@api/schemas.zod`), extended so that:
     - `tag` goes through `wellFormedLocale`;
     - `name` and `nativeName` are validated by `localeService.localeDisplayName`.
  2. If validation fails, it returns early. `parseBody` is passed `response`, which suggests it writes the error itself.
  3. Calls `localeService.createLanguage(body, callerContextOf(request))`.
  4. If `refused(response, result)` returns true, it stops.
  5. Otherwise it calls `localeService.describeStoredLanguage(result.data, localeService.standingOn(request.caller))` to build the `Language` to return.
  6. Sets `location` to `/locales/<tag>`, calls `answerAsResource(response, language, location)`, then sends `createdResponse<Language>(response, language, location)`.
  7. Any rejection goes to `catchAs(response, 'createLocale')`.

## Relationships
- **`src/infrastructure/http/controller.ts`**: provides `parseBody`, `refused` and `catchAs`, which handle validation, service refusals and error mapping.
- **`src/infrastructure/http/preconditions.ts`**: `answerAsResource` marks the response as the created resource, using the real tag and location. This means the first edit needs no re-read.
- **`src/infrastructure/http/request.ts`**: `callerContextOf` builds the caller context passed to the service.
- **`src/infrastructure/http/response.ts`**: `createdResponse` sends the created response with its location.
- **`src/infrastructure/http/schemas.ts`**: `wellFormedLocale` refines the `tag` field.
- **`src/modules/locales/services/index.ts`**: supplies `localeService`, which does the creation, display-name validation, response shaping and caller standing.
- **`src/modules/locales/routes.ts`**: presumably mounts this handler on `POST /locales`. The routes file isn't shown here.
- **`src/modules/locales/tests/unit/service.test.ts`**: a neighbor in the graph. This file shows no direct interaction with it.
- **`src/types/index.ts`**: provides the `CreateLocaleRequest` and `Language` types.

## Notes
- The handler is not `async`. It returns a promise chain and relies on `.catch(catchAs(...))` for failures.
- Because the `.catch` is attached at the end of the chain, it also covers errors thrown in the `.then` callbacks.
- The Location header and the `answerAsResource` call use the tag from the stored language, not the tag from the request body.
