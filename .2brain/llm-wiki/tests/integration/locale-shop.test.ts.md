---
source: tests/integration/locale-shop.test.ts
source_sha256: 055860a69d6b340642a41905d8fd55af6f42596d572b862f57f10372ac0c4e16
context_sha256: 7b577fc1c214ff74421f78c7b282be3a61cfffcfe8c9ae78ba654190042f0b77
generated_at: 2026-12-14T15:42:46.429340+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/locale-shop.test.ts

## Purpose
Integration test for per-request locale negotiation on `POST /tasks`, a route that validates in the controller against an orval-generated Zod schema that declares no messages. It checks that validation errors come back in the language the client asked for (via `Accept-Language`), complementing the broader negotiation tests in `locale.test.ts`. It lives in its own file because the route belongs to the tasks module (`// requires-module: tasks`), so a tier without that module carries no such file.

## Key elements
- `emailRefusal(locale)`: builds the expected "not an email" message for `'en'` or `'it'` using `translator(locale)` and the keys `validation.format-email` and `validation.attributes.email`.
- `messagesOf(body)`: extracts the `message` strings from a response body's `errors` array.
- `INVALID_CONTACT`: payload with an invalid email and empty `subject` and `message`. It produces three validation errors, and the route is public and rejected before any repository call.
- `contactWith(acceptLanguage?)`: starts `api().post('/tasks')` and sets `Accept-Language` only if a value is given.
- Test suite "generated-schema validation answers in the negotiated language":
  - With `it`, the response is 422 with `content-language: it`, and it contains the Italian email refusal.
  - With no header, the response is 422 and contains the English email refusal.
  - "Never leaves a Zod default on the wire": sends `it` and `en` in parallel, expects 3 messages each, requires every Italian message to differ from its English counterpart, and requires that none looks like a raw dictionary key.

## Relationships
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): supplies `translator`, so expected strings come from the same translation function the app uses.
- `@tests/http` (`tests/support/http.ts`): supplies `api()`, the HTTP client for requests. The import is from `@tests/http`; the related `tests/support/api.ts` and `src/infrastructure/i18n/context.ts` are not imported directly here.
- The header comment mentions `@infrastructure/http/validation-messages`, which globally translates Zod refusals. It is not imported here and is the behavior under test.

## Notes
- No database is needed, because the route rejects before any repository call.
- The "differs between languages" assertion deliberately avoids hard-coding copy. An untranslated Zod default would be identical in both languages, so it would fail the test.
- The raw-key check uses the regex `/^\w+(?:\.[\w-]+)+$/` to catch messages that are dictionary keys.
