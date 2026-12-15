---
source: tests/integration/scenarios/webhooks-seed.test.ts
source_sha256: c2d5f68dd14fd727ccde7025ef7c4be69b4d6426eb2654a4485fc50a8a53f7cc
context_sha256: 07ed17fd588f88d8dadf9e77d9ab7a42a5327618d15813692044d4e0f5dc2702
generated_at: 2026-12-14T15:49:21.509827+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scenarios/webhooks-seed.test.ts

## Purpose
Integration test guarding the demo's seeded webhook subscription. It checks that the row `seedWebhooksCollection()` writes straight to the database is an ordinary, editable subscription: its `https://` URL must pass the contract's edit body schema and be saved by the service's `update`. A record its own edit form cannot save is the failure this prevents.

## Key elements
- `SINK_URL` — `https://127.0.0.1:3070`, the sink address used by the live recipe and `.env-example`.
- `ORIGINAL_ROOTS` — the process's default TLS CA certificates, captured at load so they can be restored.
- `context` — the request context for edits: a `manager` caller (via `callerAs`) with `tenantId` set to `DEPLOYMENT_TENANT_ID`, and `analyticsConsent: false`.
- `beforeEach` — sets `NODE_WEBHOOK_DEMO_SINK_URL` to `SINK_URL` and calls `registerWebhookSinkExemption()`, as the development doubles do.
- `afterEach` — calls `clearSsrfExemptOrigins()` and `tls.setDefaultCACertificates(ORIGINAL_ROOTS)`.
- `seededSubscription()` — seeds, then reads the single subscription through `webhookSubscriptionRepository.search({}, UNSCOPED, { _id: 1 })`. It throws if nothing was written.
- Test cases in `describe('seedWebhooksCollection')`:
  - Seeds nothing (`[]`) when `NODE_WEBHOOK_DEMO_SINK_URL` is undefined.
  - The URL matches `https://127.0.0.1:3070/<36-char uuid-like id>`.
  - The URL plus a description passes `UpdateWebhookSubscriptionBody.safeParse` (imported from `@api/schemas.zod`).
  - `update(...)` with a new URL on the sink host (`/another-session`) returns `success: true`.

## Relationships
- `scenarios/webhooks.ts` — provides `seedWebhooksCollection`, the unit under test.
- `scenarios/support/doubles/webhook-sink.ts` — `registerWebhookSinkExemption` registers the sink origin as exempt from the private-address check.
- `src/infrastructure/adapters/ssrf-exemptions.ts` — `clearSsrfExemptOrigins` undoes that registration after each test.
- `src/modules/webhooks/repository.ts` — `webhookSubscriptionRepository` is used to read back the seeded row.
- `src/infrastructure/persistence/create-repository.ts` — supplies `UNSCOPED` so the search bypasses tenant scoping.
- `src/modules/webhooks/services/subscriptions.ts` — `update` is the service call exercised by the edit test.
- `src/kernel/access/tenant.ts` — supplies `DEPLOYMENT_TENANT_ID` for the edit context.
- `tests/support/callers.ts` — `callerAs('manager')` builds the caller.
- `tests/support/environment.ts` — `setEnvironment` sets or unsets the sink env var.
- `tests/support/setup-test-db.ts` — `setupTestDb()` is called at module top level to prepare the test database.

## Notes
- The sink's origin is exempt from the private-address check only, which is why a loopback `https://` URL passes at all.
- `tls.setDefaultCACertificates` needs Node >= 24.5. The restore in `afterEach` keeps the sink's CA from leaking into other files in runners that share a process (`--runInBand`, Stryker).
