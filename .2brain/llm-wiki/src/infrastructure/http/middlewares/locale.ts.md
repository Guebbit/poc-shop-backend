---
source: src/infrastructure/http/middlewares/locale.ts
source_sha256: 84a92b7ecc72b19028bde4ea45da6a5f10b13f67962d5022ae381727299489b4
context_sha256: 1f92ed06925074e429884bb91d0988fff30765168f791283a33cc275ea1ca881
generated_at: 2026-12-14T11:02:49.409432+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/locale.ts

## Purpose
Express middleware that negotiates the request's language once, before routing, from `Accept-Language`. It exposes the result explicitly (`request.locale`, `request.t`) and ambiently via AsyncLocalStorage, so services, repositories, and Zod thunks that import `t` from `@infrastructure/i18n` get the same binding. It also sets `Content-Language` and `Vary: Accept-Language` on responses, except for language-neutral reads.

## Key elements
- `attachLocale(request, response, next)`: the middleware. It negotiates the locale and calls `createLocaleContext`. It then sets `request.locale` and `request.t`, labels the response (or records it as unlabelled if the read is language-neutral), and runs `next` inside `runWithLocaleContext`.
- `negotiateLocale` (private): calls `request.acceptsLanguages(...listServedLocales())`. It falls back to `getFallbackLocale()` when nothing matches, the header is missing, or the header refuses everything. Only `acceptsLanguages` is read from the request, so a stub needs nothing else.
- `setLanguageNeutralReads(declared)`: replaces the list of language-neutral path matchers with `/config` plus the declared OpenAPI-style templates. A `{name}` segment becomes `[^/]+`. It is called once at startup with `[]` so `/config` works before any module declares, and again from the translation module's `onRegistered`. Tests call it to install fixtures.
- `isLanguageNeutral(request)`: true only for GET or HEAD whose path (trailing slash stripped) matches a listed pattern.
- `labelNeutralRefusal(response)`: adds `Content-Language` and `Vary` to a refusal on a language-neutral read, using the locale stored earlier. It does nothing on other responses. `rejectResponse` calls it.
- `labelWithLocale` and `unlabelledLocales` (private): `labelWithLocale` sets the two headers. `unlabelledLocales` is a `WeakMap<Response, string>` holding the locale of responses left unlabelled.

## Relationships
- `src/infrastructure/i18n` (`index.ts`, and by extension `catalog.ts`, `context.ts`, `served.ts`): supplies `createLocaleContext`, `getFallbackLocale`, `listServedLocales` and `runWithLocaleContext`.
- `src/infrastructure/http/response.ts`: `rejectResponse` calls `labelNeutralRefusal`. The `WeakMap` design mirrors `doNotRetryResponses` there.
- `src/modules/locales/module.ts`: the translation module that calls `setLanguageNeutralReads` from `onRegistered`, passing the modules' `languageNeutralReads`.
- `src/app.ts`: mounts `attachLocale` before the routes.
- Tests: `tests/unit/infrastructure/http/middlewares/locale.test.ts` covers the file directly. The payments webhook integration tests (`webhook-no-body`, `webhook-rate-limit`) are also graph neighbors.

## Notes
- Offered locales come from `listServedLocales()`, with the fallback first. `negotiator` answers a bare `*` or a missing header with the first candidate, so this ordering makes those cases resolve to the fallback.
- Switched-off or unknown language tags fall back as if no header were sent.
- Language-neutral routes are matched by a list rather than a route flag. `attachLocale` runs before routing, so it cannot know which route will match, and a global header cannot be removed afterwards.
- `GET /config` is language-neutral but is not cached in Redis. Per-module lists must stay equal to their `languageNeutral` `setCache` routes, which a language-neutral-routes test checks.
- `unlabelledLocales` is a `WeakMap` rather than `response.locals` because `rejectResponse` is called with hand-built response stubs that have no `locals`.
- Language-neutral success responses carry neither `Content-Language` nor `Vary`, because their body contains no words to vary on.
