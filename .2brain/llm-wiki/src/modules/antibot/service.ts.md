---
source: src/modules/antibot/service.ts
source_sha256: c7fe34220ebf2976def01596abd34dd5ccfc4b318b361129f5f1fd71a285f946
context_sha256: de8db32ce8e5885dd1ca22430a712c5bcb16cbd9a80d1ff5b970ff919e67919e
generated_at: 2026-12-14T12:06:45.454650+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/service.ts

## Purpose
Builds the antibot module's contribution to `GET /config`. It reports which human-challenge provider is active, the public parameters the client needs to render that provider's widget, and a summary of the other antibot "rungs" (identity budgets and email policy).

## Key elements
- `antibotService.config()` is the only export. It returns `Promise<AntibotConfig>` with this shape:
  - `provider`: the resolved provider's `name`.
  - `parameters`: `provider.publicParameters(CHALLENGE_URL)`.
  - `rungs.identityBudgets`: always `true`.
  - `rungs.emailPolicy`: the result of `resolveEmailPolicy()`.
- `CHALLENGE_URL` is a private constant, `'/antibot/challenge'`. Self-hosted providers use it to point at the module's challenge route.

## Relationships
- Calls `resolveHumanChallengeProvider` from `src/infrastructure/adapters/antibot-providers/index.ts` to get the active provider.
- Calls `resolveEmailPolicy` from `src/infrastructure/adapters/antibot.ts`.
- Takes the `AntibotConfig` type from `src/types/index.ts` (imported as `@types`).
- `CHALLENGE_URL` has to match the `basePath` in `src/modules/antibot/module.ts` plus the module's `/challenge` route, as the source comment says.
- `src/modules/antibot/index.ts` and `src/modules/antibot/tests/unit/service.test.ts` are also graph neighbors. The file content doesn't show how they use it, and the test file presumably covers the service.

## Notes
- `config` runs the resolvers inside a promise chain (`Promise.resolve().then(...)`). A bad `NODE_ANTIBOT_PROVIDER` or `NODE_ANTIBOT_EMAIL_POLICY` therefore shows up as a rejection, not a synchronous throw. The caller treats that rejection as a server error.
- The default `none` provider returns an empty parameter map, which means the client renders nothing.
- The challenge path is defined here, not in the provider adapter, because an adapter must not know its own mount path.
- `identityBudgets: true` is hardcoded and isn't read from configuration.
