---
source: src/infrastructure/http/middlewares/antibot-log.ts
source_sha256: 0d01d7f199fd5da4a740683927980d54c0ee0c788a5453f37850268c8839acf5
context_sha256: 46dd82454c5804ad593381fbe608a06e053bcf0a4a43f7633afeea13813a4288
generated_at: 2026-12-14T10:57:31.379865+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/antibot-log.ts

## Purpose
Provides the single log line and the single HTTP-refusal shape used by every anti-automation "rung". A shared `rung` field lets a rate-limit refusal, an email-policy refusal, and a human-challenge refusal be told apart in one log stream, instead of each file writing its own message format.

## Key elements
- `AntibotRung`: union type `'rate-limit' | 'email-policy' | 'human-challenge'`. It matches the names the human-challenge module's `GET /config` entry publishes under `rungs`.
- `logAntibotRefusal(rung, method, path, status)`: warn-logs `Antibot refused <method> <path>` with metadata `{ rung, method, route, statusCode }`. It takes plain strings and a number rather than `Request`/`Response`, so non-middleware callers can use it. The email-policy check runs inside a service and is the example given.
- `refuseAntibot(rung, request, response, status, errors)`: calls `logAntibotRefusal` with `request.method` and `request.path`, then returns `rejectResponse(response, status, errors)`. The caller chooses the status, code and message.

## Relationships
- `src/infrastructure/adapters/logger.ts`: supplies `logger`, used for the `warn` call.
- `src/infrastructure/http/response.ts`: supplies `rejectResponse` and the `ResponseErrorItem` type. Refusals go out through this shared error envelope.
- `src/infrastructure/http/middlewares/rate-limit.ts` and `human-challenge.ts`: sibling anti-automation rungs. They are the intended users of this shared logging and refusal shape.
- `src/modules/account/controllers/post-signup.ts`: related through the dependency graph. The file's header says rung 2's email-policy check is read from inside a service, which is why `logAntibotRefusal` does not require `Request`/`Response`.

## Notes
- `status` is whatever the caller actually answers. Usually that is a refusal (429, 403). Rung 2's 201 "ruse" logs its true status here, because the response itself lies about it.
- `refuseAntibot` exists so refusals use the shared error envelope and never express-rate-limit's own plain-text body. A 429 and a 403 mean different things, so status, code and message stay with the caller.
- The log call is wrapped in `// Stryker disable all` / `// Stryker restore all`, which excludes it from mutation testing.
