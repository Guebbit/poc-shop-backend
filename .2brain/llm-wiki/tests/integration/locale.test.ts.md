---
source: tests/integration/locale.test.ts
source_sha256: e69ec1e7399b8e69341dc0c6dfe42749dbf6cfbd06a2096288e85df7ffcca810
context_sha256: 1612b99f593cff969428de6cf88dfdf053ab0180be115a389cf8eb3b454d4732
generated_at: 2026-12-14T15:43:01.541708+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/locale.test.ts

## Purpose
Integration tests for per-request locale negotiation. They drive the real middleware stack (`attachLocale`, routes, Zod validation thunks, `rejectResponse` error shaping) through `POST /account/signup`, whose validation rejects before any repository call, so no Redis or queue is needed. The most important case is the concurrency test, which guards `@infrastructure/i18n` against being replaced by a global `i18next.changeLanguage()` call.

## Key elements
- `emailRefusal(locale)`: builds the expected "not an email" message by calling `translator(locale)` with the same `t` the app uses.
- `INVALID_SIGNUP`: a signup body with every field invalid, so every message gets translated.
- `signupWith(acceptLanguage?)`: starts `POST /account/signup`, setting `Accept-Language` only when one is given.
- `messagesOf(body)`: extracts the `message` values from `body.errors`.
- `describe('Accept-Language negotiation')`:
  - Italian when requested.
  - English by default.
  - English fallback for an unsupported language (`de`).
  - `q`-weights take priority over header order.
  - A region tag (`it-CH`) matches its base language.
  - `Vary` includes `accept-language`.
  - The locale survives a multipart upload (`PATCH /account` with a signed-in user, expecting a 422 `unrecognized-keys` message in Italian).
  - Twenty concurrent requests alternating `en`/`it` each get their own language.
- `describe('a failure with no message of its own')`: checks that the following get the `generic.*` text in Italian plus `Content-Language: it`:
  - An unknown route (404).
  - Malformed JSON (400).
  - An oversized body (413).
  - It also checks that `title` stays English (`Not Found`) while `detail` and `errors[]` are translated.

## Relationships
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): provides `translator`, which builds expected strings so the tests don't hardcode copy.
- `@tests/http` (`tests/support/http.ts`, with `tests/support/api.ts` as a neighbor): supplies `api()` for requests and `authenticateAs('user')` for the bearer token in the multipart case.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` is called at module level. Only the multipart case needs it, to sign a user in.
- `src/infrastructure/i18n/context.ts` (the async-context store, per the ALS comments) is not imported here. These tests exercise it indirectly through the app.

## Notes
- The multipart test exists because of a specific failure. The upload middleware consumes the request stream, which loses the AsyncLocalStorage store. Zod messages then fell back to the boot language even though `Content-Language: it` was still set. The JSON cases cannot catch this, because the JSON body parser has already buffered the body before `attachLocale` runs.
- The 400/413 (and the global limiter's 429) tests only pass if `attachLocale` is mounted before request parsing in `createApp`. The 429 case is not tested here, because building a second app with a small budget would leave the i18n module unbooted after a reload.
- The multipart test is preceded by two stacked doc comments. The second explains that signup no longer takes an image, so `PATCH /account` is used instead.
- `title` is deliberately not translated, while `detail` and `errors[].message` are.
