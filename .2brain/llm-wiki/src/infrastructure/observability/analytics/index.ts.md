---
source: src/infrastructure/observability/analytics/index.ts
source_sha256: 34a27f0eec7d9d9adec7bd4fdbe5875fbee0444835b5e6d7e7af741dbc6aabe7
context_sha256: e54ed08b16eda5c79e756c96d8f9ac251c75a4ae00de552e39695ac701722606
generated_at: 2026-12-19T11:03:53.203865+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/analytics/index.ts

## Purpose
Defines the product-analytics port (`AnalyticsProvider`), the event/payload types, and the registry of implementations behind it. It is separate from metrics and tracing: it answers product questions, not operational ones. `NODE_ANALYTICS_PROVIDER` selects the implementation (`umami` by default, `posthog`, or `none` to collect nothing). The file also holds the consent gate and the emit helpers that modules call.

## Key elements
- **`AnalyticsEventMap`**: an empty interface that each module augments through declaration merging. This keeps `infrastructure` from importing module code.
- **`AnalyticsEventName`**: the union of all event names declared across `AnalyticsEventMap`.
- **`AnalyticsEvent`**: the core payload. It has `distinctId`, `event` and optional `timestamp`, `traceId`, `properties`, `clientIp`, `userAgent` and `hostname`. The last three are used for visitor attribution.
- **`AnalyticsEventInput`**: `AnalyticsEvent` plus a required `analyticsConsent: boolean | undefined`. Consent is a gate input and never reaches the provider.
- **`AnalyticsProviderName`**: `'umami' | 'posthog' | 'none'`.
- **`AnalyticsProvider`**: the port, with these methods:
  - `name`: the provider's name.
  - `capture(event)`: fire-and-forget.
  - `configured()`: reports whether the provider can deliver.
  - `forget(distinctId)`: awaited GDPR erasure that rejects on failure.
  - `shutdown()`: flushes buffers and releases the client.
- **`resolveAnalyticsProvider()`**: returns the configured provider, memoised on first use. It throws on an unknown `NODE_ANALYTICS_PROVIDER`.
- **`resetAnalyticsProvider()`**: a test seam that clears the memo and calls `resetPostHogClient`.
- **`buildAnalyticsBase(context)`**: builds `distinctId` (`caller.id` or `'anonymous'`), `traceId` (from the active OTel span), `clientIp`, `userAgent`, `hostname` and `analyticsConsent` from a `CallerContext`.
- **`emitAnalyticsEvent(event)`**: applies the consent gate, strips `analyticsConsent`, then calls `capture` on the resolved provider.
- **`shutdownAnalytics()`**: shuts down the provider and clears the memo. It is a no-op if no provider was ever resolved.
- **`analyticsProviderProbe`**: a boot probe made with `defineProbe('analytics-provider', resolveAnalyticsProvider)`.

## Relationships
- **`umami.ts`, `posthog.ts`, `none.ts`** (in `src/infrastructure/observability/analytics/`): the three adapters registered in the provider registry. `posthog.ts` also supplies `resetPostHogClient`.
- **`src/infrastructure/runtime/provider-registry.ts`**: supplies `createProviderRegistry` and `requireProvider`, which build and resolve the registry.
- **`src/infrastructure/observability/config.ts`**: `analyticsConfig()` supplies `NODE_ANALYTICS_PROVIDER` and `NODE_ANALYTICS_REQUIRE_CONSENT`.
- **`src/infrastructure/observability/span-context.ts`**: `getActiveSpanContext()` supplies the `traceId`.
- **`src/infrastructure/config/define.ts`**: supplies `defineProbe`.
- **`src/app/config.ts`**: wires `analyticsProviderProbe` so a bad provider name fails at boot.
- **`src/infrastructure/runtime/server-lifecycle.ts`**: calls `shutdownAnalytics` last in the shutdown chain.
- **`src/modules/account/*`** (`module.ts` and the account-deletion, logout, oauth and profile services): the account module's analytics consumers. The account-deletion service is the likely caller of `forget`, but this file doesn't confirm that.
- **`src/infrastructure/http/middlewares/idempotency.ts`**: a graph neighbour. This file shows no direct interaction with it.

## Notes
- **Consent gate**: `false` never captures and `true` always captures. `undefined` captures only when `NODE_ANALYTICS_REQUIRE_CONSENT` is off. That setting defaults to `true` (opt-in), per the GDPR Art. 25(2) privacy-by-default reasoning in the source. `analyticsConsent` is a required key, so a call site that omits it fails to compile.
- **Unauthenticated traffic**: all of it shares `distinctId` `'anonymous'`. Umami still separates visitors by IP and user-agent, but PostHog does not.
- **Umami timestamps**: the Umami provider does not send `timestamp`, so replayed events are dated at ingest time. Umami also discards events that have no user-agent.
- **Error handling**: `capture` must never delay or fail a request. `forget` is the exception, because it rejects so the outbox relay can retry it or mark it dead.
- **Adding a provider**: add one adapter file and one registry entry.
- **Event ownership**: each event has exactly one emitter, shared with the frontend namespace. `tests/cross-cutting/analytics-events.test.ts` enforces this.
