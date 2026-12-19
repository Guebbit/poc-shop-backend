---
source: src/modules/antibot/module.ts
source_sha256: 7aa244df20493dd10777dcd65b14a86b3f1b3aa8b4fff25554cb3e4c6caf45c2
context_sha256: 6a7ca7a2a61ebb56e06442ec1f1223d6c3bd672a3aed02905583428ef2fc341e
generated_at: 2026-12-19T11:19:35.193660+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/module.ts

## Purpose
Module manifest for the `antibot` module. It publishes which human-challenge provider is active, so a frontend knows whether to render a widget before submitting a guarded form. It deliberately contains no boot-time checks. The gate itself is a cross-cutting middleware (`humanChallengeGate`), and `account` and `tasks` depend on `infrastructure/adapters/antibot-providers` directly. `src/app/config.ts` validates the provider selection and its secrets.

## Key elements
- **Default export** is an object that `satisfies AppModule`. It is the module's registry entry:
  - `name: 'antibot'`.
  - `mounts`: one mount at `/antibot` using the `router` from `./routes`.
  - `publicConfig`: calls `antibotService.config()` and wraps the result as `{ antibot }`, for the `GET /config` response. It rejects if `NODE_ANTIBOT_PROVIDER` or `NODE_ANTIBOT_EMAIL_POLICY` names something this build doesn't have.
  - `personalData: 'none'`: the module has no persistence and collects no data. It issues a stateless challenge to a caller who has no account yet.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type that the manifest must satisfy.
- `src/modules/antibot/routes.ts`: supplies the `router` mounted at `/antibot`.
- `src/modules/antibot/service.ts`: supplies `antibotService`, whose `config()` backs `publicConfig`.
- `src/modules/antibot/openapi.yaml`: no import appears in this file. It is a sibling in the same module directory.

## Notes
- This module has no persistence and no locales. It doesn't enforce the challenge. The gate keeps running even if this module's HTTP route isn't mounted.
- Provider and secret validation lives in `src/app/config.ts`, not here.
- Further background is in `docs/modules/antibot.md#its-neighbourhood`.
