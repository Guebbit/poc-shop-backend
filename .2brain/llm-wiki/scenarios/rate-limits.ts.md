---
source: scenarios/rate-limits.ts
source_sha256: 35bc4a49266f05499bf1d56e209eca6037facda8fc09ef4ffa6941b52adba2cc
context_sha256: a87d9c1e959134de2a4bf389df1601c249cabf8746b7636c6e466cf94c627336
generated_at: 2026-12-14T10:06:48.074604+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/rate-limits.ts

## Purpose
Defines the environment-variable overrides that raise rate-limit budgets for scripted drivers of the API, as opposed to people browsing it. Scripts such as `run-server.ts` (serving the paired e2e suite) and `apply.ts` (building the shop's history) send hundreds of requests from one address within seconds, which the anti-automation limiters would otherwise refuse. The resulting 429 would land on an arbitrary request and look like a broken login. These overrides are never meant for a real deployment.

## Key elements
- `SCRIPTED_RATE_LIMITS` – map of every rate-limit env var to `'100000'`, plus `NODE_RATE_LIMIT_REDIS_URL: ''`. The blank value forces in-memory counters instead of the deployment's Redis.
- `LIVE_SPEC_BUDGETS` – the budgets that live-run specs read for real and that must stay at the deployment's own value:
  - `NODE_SUBMISSION_RATE_LIMIT_MAX`
  - `NODE_SUBMISSION_RATE_LIMIT_EMAIL_MAX`
  - `NODE_SUBMISSION_RATE_LIMIT_BLOCK_MAX`
  - `NODE_MFA_SEND_MAX`
  - `NODE_MFA_ACCOUNT_SEND_MAX`
- `LIVE_RATE_LIMITS` – `SCRIPTED_RATE_LIMITS` minus `LIVE_SPEC_BUDGETS`, and without the private-counters entry, so a live run's counters stay in its Redis.
- `DEMO_BANK_TRANSFER` – fictional `NODE_BANK_TRANSFER_BENEFICIARY`, `NODE_BANK_TRANSFER_IBAN` and `NODE_BANK_TRANSFER_BIC` values. They make `GET /payments/methods` offer bank transfer, which the `shop` scenario's `order.awaitingTransfer` guarantee needs.
- `SCRIPTED_MAX` and `PRIVATE_COUNTERS` – internal constants, not exported.
- `RAISED_RATE_LIMIT_ENV_VARS` – internal list of env-var names, built at module load.

## Relationships
- `src/infrastructure/config/shared-rules/load.ts` and `rate-limits.ts` – `loadSharedRules('rate-limits', rateLimitsSchema)` supplies the global budgets' env-var names.
- `scripts/docs/module-descriptor.ts` and `scripts/modules-on-disk.ts` – `readAllModuleDescriptors(MODULES_ROOT)` supplies each module's `rateLimits` env-var names.
- `scenarios/run-server.ts` and `scenarios/run-live.ts` – the consumers. Per the file's own docs, the server entry serves the e2e suite and the live entry raises `LIVE_RATE_LIMITS`.
- `scenarios/support/scripted-environment.ts` – a graph neighbor. This file's content doesn't show how the two interact.
- `tests/unit/scenarios/rate-limits.test.ts` and `rate-limits-shop.test.ts` – unit tests for this module.

## Notes
- The env-var names are read from YAML (the shared rules and each module's `module.yaml`), not from `enabledModules`. Limiters read their budget once at import, so the names are needed before modules are imported.
- Modules that are on disk but not enabled are raised too, which has no effect.
- `NODE_MFA_CHALLENGE_MAX` is deliberately excluded. It is sized to a challenge's lifetime rather than request volume, and no scripted driver trips it.
- The `100000` value is far above the suites' own `1000` because `run-server.ts` serves the whole e2e suite from one process, whose counters accumulate across specs within a sixty-second window. Building the shop takes several hundred requests before the first spec starts.
- The Redis override is a blank string rather than an absent variable, so it beats the `.env` file's own limits URL when set before dotenv runs.
- `DEMO_BANK_TRANSFER` values apply only where nothing is already set, so a deployment's own `.env` values win.
- A new live spec that asserts a real 429 must add its budget to `LIVE_SPEC_BUDGETS`.
