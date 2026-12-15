---
source: src/infrastructure/adapters/antibot-providers/index.ts
source_sha256: 3ca5513fbb6ba6bc006db91600c5ebb5acb21434e337e38dc14b7eff472135e0
context_sha256: beba516a9b044d40f5c9ee726e627ef499b654bb4df1a8c8f42687135a9eb6a9
generated_at: 2026-12-14T10:46:00.292499+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/antibot-providers/index.ts

## Purpose
Defines the human-challenge port ("rung 3" of the anti-automation ladder) and selects which implementation serves it. The provider is a deployment decision made through `NODE_ANTIBOT_PROVIDER`. The boilerplate ships `none`, and a live project adds one adapter file plus one registry line.

## Key elements
- `IssuedChallenge`: the challenge a self-hosted provider returns to the client verbatim. It holds `parameters` and an HMAC `signature`. It is declared here, not imported from `@types`, so infrastructure does not depend on a schema that one module owns. It matches the module's `AntibotChallenge` field for field.
- `ChallengeParameters`: ALTCHA's parameter set (`algorithm`, `nonce`, `salt`, `cost`, `keyLength`, `keyPrefix`, and optional `keySignature`, `memoryCost`, `parallelism`, `expiresAt`).
- `HumanChallengeProvider`: the interface an implementation must satisfy.
  - `name`: the value `NODE_ANTIBOT_PROVIDER` selects.
  - `publicParameters(challengeUrl)`: returns the flat string map the frontend needs to render the widget. Everything in it is public.
  - `issueChallenge?()`: optional, for self-hosted providers only.
  - `verify(token, remoteAddress?)`: returns a `RungVerdict`. A refusal is a normal answer, and only transport failures throw.
- `registry`: a private `createProviderRegistry` map of `none`, `turnstile` and `altcha`.
- `resolveHumanChallengeProvider()`: looks up the configured provider through `requireProvider`, reading `antibotConfig().NODE_ANTIBOT_PROVIDER`. It defaults to `none` and throws on an unknown name.
- `isHumanChallengeEnabled()`: true when the resolved provider's name is not `none`.
- `humanChallengeProviderProbe`: a boot probe made with `defineProbe('antibot-provider', resolveHumanChallengeProvider)`.

## Relationships
- `none.ts`, `turnstile.ts` and `altcha.ts` are the registered implementations.
- `../antibot-verdict` supplies `RungVerdict`, the return type of `verify`.
- `@infrastructure/runtime/provider-registry` supplies `createProviderRegistry` and `requireProvider`.
- `@infrastructure/adapters/config` supplies `antibotConfig()`, the source of `NODE_ANTIBOT_PROVIDER`.
- `@infrastructure/config/define` supplies `defineProbe`.
- `src/app/config.ts` is the likely consumer of the boot probe. The file's own comment says the probe has no config shape because the resolver imports the config, so the config cannot import the resolver.
- The antibot module (`src/modules/antibot/service.ts`, `src/modules/antibot/controllers/get-antibot-challenge.ts`) and `src/infrastructure/http/middlewares/human-challenge.ts` are graph neighbors of this file. The controller passes `IssuedChallenge` straight to `successResponse<AntibotChallenge>` with no cast.
- Tests: `tests/unit/infrastructure/adapters/antibot-providers/index.test.ts` and `tests/unit/scenarios/no-human-challenge.test.ts`.

## Notes
- The provider is resolved on every call, not memoised. The comment explains that the other rungs also read their env fresh and that a registry lookup is cheap.
- An unknown provider name throws instead of falling back to `none`. A fallback would turn a typo into a silent loss of protection.
- `none` runs in-process, which is why token forgery and replay count as "no surface" for it. A real vendor implementation must verify the token against the vendor's own endpoint, never by decoding it locally. It must take the secret from the environment, not the request. It must treat a network failure as `refused`, not as a pass.
- A vendor-hosted provider ignores `challengeUrl` and omits `issueChallenge`.
