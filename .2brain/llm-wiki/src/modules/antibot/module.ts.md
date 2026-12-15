---
source: src/modules/antibot/module.ts
source_sha256: 7aa244df20493dd10777dcd65b14a86b3f1b3aa8b4fff25554cb3e4c6caf45c2
context_sha256: 92c5867f05c19110eaac126097e014cfef80597a4d36a16fa531a6bbca9922ea
generated_at: 2026-12-14T12:05:46.899802+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/module.ts

## Purpose
Manifest for the `antibot` module. It publishes which human-challenge provider is active, so a frontend knows whether to render a challenge widget before submitting a guarded form. The gate that enforces the challenge is a separate cross-cutting middleware (`humanChallengeGate`), not part of this module.

## Key elements
- **Default export** is an object that `satisfies AppModule`, the module's entry for the kernel registry.
  - `name: 'antibot'`.
  - `mounts`: a single mount at `/antibot` using the `router` from `./routes`.
  - `publicConfig`: calls `antibotService.config()` and wraps the result as `{ antibot }` for `GET /config`. The promise rejects if `NODE_ANTIBOT_PROVIDER` or `NODE_ANTIBOT_EMAIL_POLICY` names something this build doesn't have.
  - `personalData: 'none'`: the module has no persistence and collects no data. The challenge is stateless and issued to a caller who has no account yet.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type that the manifest must satisfy.
- `./routes`: supplies `router`, which is mounted at `/antibot`.
- `./service`: supplies `antibotService`, whose `config()` backs `publicConfig`.
- `src/modules/antibot/module.yaml`: sits alongside this manifest. This file doesn't reference it.

## Notes
- The manifest has no boot-time checks. `src/app/config.ts` validates the provider selection and its secrets, because the gate keeps running even if this module's HTTP route isn't mounted.
- `account` and `tasks` depend on `infrastructure/adapters/antibot-providers` directly, not on this module.
- The module declares no persistence and no locales.
