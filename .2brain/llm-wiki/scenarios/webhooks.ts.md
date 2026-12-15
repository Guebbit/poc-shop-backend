---
source: scenarios/webhooks.ts
generated_at: 2026-12-14T10:11:30.225096+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/webhooks.ts

## Purpose
Supplies the webhooks module's slice of the demo dataset: a single demo webhook subscription pointing at a local webhook sink (`webhook-tester`). It is inert by default: it seeds nothing unless `NODE_WEBHOOK_DEMO_SINK_URL` is set, so developers who don't enable the `integrations` profile don't get a dead subscription that auto-disables in their logs.

## Key elements
- `seedWebhooksCollection()`: reads `demoSinkConfig().NODE_WEBHOOK_DEMO_SINK_URL`. If it is unset, it resolves to `[]`. Otherwise it builds one subscription fixture and inserts it with `insertIfAbsent`, resolving to a one-element `SeedOutcome[]`.
- `moduleFixture`: `{ seed: seedWebhooksCollection }`, this module's entry in the `shop` fixture table.
- `WEBHOOK_SUBSCRIPTION_ID`: fixed `_id`, so re-seeding is a no-op.
- `WEBHOOK_SESSION_ID`: fixed UUID appended to the sink URL. `webhook-tester`'s `AUTO_CREATE_SESSIONS=true` creates the session on the first POST, so nobody has to open the UI first.
- `WEBHOOK_DEMO_SECRET_ID` and `WEBHOOK_DEMO_SECRET`: a fixed ring-entry id and a fixed `whsec_…` plaintext secret. It base64-decodes to "demo-webhook-secret-do-not-use-in-production".
- The fixture itself has tenant `DEPLOYMENT_TENANT_ID`, event types `['*']`, `consecutiveFailures: 0`, the description "Demo sink (webhook-tester)", and a URL of the sink base (trailing slashes stripped) plus `/<session id>`. It carries one ring secret whose ciphertext comes from `encryptRingSecret`.

## Relationships
- `scenarios/config.ts`: provides `demoSinkConfig()`, the source of `NODE_WEBHOOK_DEMO_SINK_URL`.
- `scenarios/seed.ts`: provides `insertIfAbsent` and the `SeedOutcome` type. The seed runs as part of the furnished seed, which is also behind `shop`.
- `src/kernel/access/tenant.ts`: provides `DEPLOYMENT_TENANT_ID`, used as the subscription's tenant.
- `src/modules/webhooks/repository.ts`: `webhookSubscriptionRepository` is the target of the insert.
- `src/modules/webhooks/secrets.ts`: `encryptRingSecret` encrypts the demo plaintext for the ring entry. The file's docs also refer to `mintRingSecret` and `generatePlaintextSecret` there.
- `tests/integration/scenarios/webhooks-seed.test.ts`: the integration test for this seed.

## Notes
- The secret is fixed rather than minted because a minted plaintext exists only in the response that minted it, so this file could never hand it to `webhook-tester` for signature checks. It is demo-only and never a real secret.
- The URL is `https://` so the edit form can save it. It is reachable only because the development doubles (`scenarios/support/doubles/webhook-sink.ts`) register the sink's origin with the SSRF guard, which lets that one loopback origin through. The sink's certificate comes from the test CA.
- `createdAt` is set explicitly to satisfy the ring entry's type. Mongoose keeps a supplied `createdAt`, so that value is the one stored.
- `moduleFixture` is picked up by `npm run regenerate` (which generates `scenarios/module-fixtures.generated.ts`), so deleting this file removes the fixture entry.
