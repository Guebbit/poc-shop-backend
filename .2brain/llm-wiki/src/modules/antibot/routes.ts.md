---
source: src/modules/antibot/routes.ts
source_sha256: 41acc744098facf379548d66b216350bf56d6ee693a04dbce323030b4d2ec36c
context_sha256: 7b1f59624054e953d1727e7aefd469f46080ae5e2f8205f3e8a4e79d73b8a098
generated_at: 2026-12-14T12:06:32.515287+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/routes.ts

## Purpose
Route table for the antibot module. It exposes one public route, which returns the challenge a self-hosted antibot provider issues so the client can render that provider's widget. Which widget the client renders is decided by `antibot` on `GET /config`, not by this file.

## Key elements
- `router` — an Express `Router` that carries the antibot endpoints.
- `GET /challenge` — mapped to `getAntibotChallenge`. Per the inline comment, it returns a 404 when the active provider issues no challenge.

## Relationships
- `src/modules/antibot/controllers/get-antibot-challenge.ts` — supplies the `getAntibotChallenge` handler that this file registers on `/challenge`.
- `src/modules/antibot/module.ts` — the module's entry point. Given the `/antibot/challenge` path in the route comment, it presumably mounts `router` under `/antibot`. This file doesn't show that mounting.

## Notes
- The route has no limiter of its own. The module doc says it is bounded only by the global burst brake in `src/app/security.ts`.
- Issuing a challenge is cheap: two random values and one HMAC, with nothing written.
- The expensive PBKDF2 work runs only on verify. That step sits behind the rate-limit budget of every route that mounts `humanChallengeGate`.
