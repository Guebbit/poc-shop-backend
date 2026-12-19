---
source: src/infrastructure/observability/analytics/index.ts
source_sha256: 34a27f0eec7d9d9adec7bd4fdbe5875fbee0444835b5e6d7e7af741dbc6aabe7
context_sha256: e54ed08b16eda5c79e756c96d8f9ac251c75a4ae00de552e39695ac701722606
<<<<<<< HEAD
generated_at: 2026-12-14T11:08:08.797663+00:00
=======
generated_at: 2026-12-19T06:14:24.027207+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/observability/analytics/index.ts

## Purpose
<<<<<<< HEAD
Defines the product-analytics port (`AnalyticsProvider`), the event/payload types, and the registry of implementations behind it. Analytics answers product questions, not operational ones (metrics/tracing). The implementation is chosen per deployment via `NODE_ANALYTICS_PROVIDER` (default `umami`; `posthog`; `none` collects nothing). It also owns the consent gate that every event passes through.

## Key elements
- `AnalyticsEventMap` – an empty interface that modules augment through declaration merging, so `infrastructure` never imports from a module.
- `AnalyticsEventName` – the union of all event names the enabled modules declare.
- `AnalyticsEvent` – core payload: `distinctId`, `event`, optional `timestamp`, `traceId`, `properties`, `clientIp`, `userAgent`, `hostname`.
- `AnalyticsEventInput` – `AnalyticsEvent` plus a required `analyticsConsent: boolean | undefined`. Consent is a gate input only, so the provider never receives it.
- `AnalyticsProviderName` – `'umami' | 'posthog' | 'none'`.
- `AnalyticsProvider` – the port:
  - `name`
  - `capture()`: fire-and-forget.
  - `configured()`
  - `forget(distinctId)`: awaited for GDPR erasure, and rejects on failure.
  - `shutdown()`
- `resolveAnalyticsProvider()` – lazily resolves and memoises the provider via `requireProvider`. It throws on an unknown provider name.
- `resetAnalyticsProvider()` – test seam that clears the memoised provider.
- `buildAnalyticsBase(context)` – builds the shared fields (`distinctId`, `traceId`, `clientIp`, `userAgent`, `hostname`, `analyticsConsent`) from a `CallerContext`.
- `emitAnalyticsEvent(event)` – applies the consent gate, strips `analyticsConsent`, then calls `capture` on the resolved provider.
- `shutdownAnalytics()` – shuts down the provider if one was resolved, then clears the handle.
- `analyticsProviderProbe` – boot probe (`defineProbe('analytics-provider', ...)`) that validates the provider name.

## Relationships
- `umami.ts`, `posthog.ts` and `none.ts` (in `src/infrastructure/observability/analytics/`) are the three adapters, registered in the `createProviderRegistry` call.
- `src/infrastructure/runtime/provider-registry.ts` supplies `createProviderRegistry` and `requireProvider`.
- `src/infrastructure/observability/config.ts` supplies `analyticsConfig()`, which provides `NODE_ANALYTICS_PROVIDER` and `NODE_ANALYTICS_REQUIRE_CONSENT`.
- `src/infrastructure/observability/span-context.ts` supplies `getActiveSpanContext()`, the source of `traceId`.
- `src/infrastructure/config/define.ts` supplies `defineProbe`.
- `src/app/config.ts` wires `analyticsProviderProbe` in for the boot check.
- `src/infrastructure/runtime/server-lifecycle.ts` calls `shutdownAnalytics` last in the shutdown chain.
- The account services (`src/modules/account/services/profile.ts`, `logout.ts`, `oauth.ts`, `account-deletion.ts`) and `src/modules/account/module.ts` sit in this file's neighbourhood. This file's comments describe the event-emitting and `forget` erasure flows, but the file itself does not import any of them.
- `src/infrastructure/http/middlewares/idempotency.ts` is a graph neighbour, but no interaction is visible in this file.

## Notes
- Consent gate: `false` never captures. `true` captures. `undefined` captures only when `NODE_ANALYTICS_REQUIRE_CONSENT` is off. Per the comments, that setting defaults to `true`, i.e. opt-in.
- `analyticsConsent` is a required key, so a call site that omits it is a compile error rather than a silently dropped event.
- Unauthenticated callers all share `distinctId` `'anonymous'`. Umami separates them through an IP and user-agent hash, but PostHog does not.
- `timestamp` is honoured only by PostHog. Umami stamps ingest time, so backfilled events land under the wrong date.
- Umami discards events that arrive without a `userAgent`.
- `shutdownAnalytics` is a no-op if no provider was ever resolved. This avoids crashing on exit over a bad provider name.
- `AnalyticsEventName` is shared 1:1 with the frontend, and `tests/cross-cutting/analytics-events.test.ts` enforces that each event has exactly one emitter.
- To add a provider, write one adapter file and add one registry entry.
=======
Defines the product-analytics port (`AnalyticsProvider`), the event/payload types, and the registry that picks an implementation. It is separate from metrics and tracing: it answers product questions, not operational ones. The provider is chosen at deploy time by `NODE_ANALYTICS_PROVIDER` (default `umami`; `posthog`; `none` to collect nothing). It also hosts the consent gate every event passes through.

## Key elements
- `AnalyticsEventMap` — empty interface that each module augments through declaration merging, so `infrastructure` never imports from a module.
- `AnalyticsEventName` — union of all event names declared by enabled modules.
- `AnalyticsEvent` — core payload: `distinctId`, `event`, and optional `timestamp`, `traceId`, `properties`, `clientIp`, `userAgent`, `hostname`.
- `AnalyticsEventInput` — an `AnalyticsEvent` plus a required `analyticsConsent: boolean | undefined`. The key is required so a call site that omits it fails to compile.
- `AnalyticsProviderName` — `'umami' | 'posthog' | 'none'`.
- `AnalyticsProvider` — the port:
  - `name`
  - `capture(event)`: fire-and-forget.
  - `configured()`
  - `forget(distinctId)`: GDPR erasure. It is awaited and rejects on failure.
  - `shutdown()`
- `resolveAnalyticsProvider()` — memoised lookup in the registry. It throws on an unknown provider name.
- `resetAnalyticsProvider()` — test seam. It clears the memoised provider and calls `resetPostHogClient()`.
- `buildAnalyticsBase(context)` — builds `distinctId` (`caller.id ?? 'anonymous'`), `traceId` (from the active OTel span), `clientIp`, `userAgent`, `hostname` and `analyticsConsent` from a `CallerContext`.
- `emitAnalyticsEvent(event)` — applies the consent gate, strips `analyticsConsent`, then calls `capture` on the resolved provider.
- `shutdownAnalytics()` — shuts down the provider and clears the handle. It is a no-op if no provider was ever resolved.
- `analyticsProviderProbe` — boot probe (`defineProbe('analytics-provider', ...)`) that resolves the provider.

## Relationships
- **`src/infrastructure/observability/analytics/umami.ts`, `posthog.ts`, `none.ts`** — the three adapters registered in the registry. `posthog.ts` also supplies `resetPostHogClient`.
- **`src/infrastructure/runtime/provider-registry.ts`** — supplies `createProviderRegistry` and `requireProvider`.
- **`src/infrastructure/observability/config.ts`** — `analyticsConfig()` supplies `NODE_ANALYTICS_PROVIDER` and `NODE_ANALYTICS_REQUIRE_CONSENT`.
- **`src/infrastructure/observability/span-context.ts`** — `getActiveSpanContext()` supplies the trace ID.
- **`src/infrastructure/config/define.ts`** — `defineProbe` creates the boot probe.
- **`src/app/config.ts`** — wires `analyticsProviderProbe` so a bad provider name is refused at boot.
- **`src/infrastructure/runtime/server-lifecycle.ts`** — calls the shutdown, which runs last in the shutdown chain.
- **Account module** (`src/modules/account/module.ts`, `src/modules/account/services/account-deletion.ts`, `src/modules/account/services/logout.ts`, `src/modules/account/services/oauth.ts`, `src/modules/account/services/profile.ts`) and **`src/infrastructure/http/middlewares/idempotency.ts`** — graph neighbors. The file itself shows no specific interaction with them. Modules would emit events through `buildAnalyticsBase` and `emitAnalyticsEvent`, and `forget` serves account erasure.

## Notes
- **Consent:** `false` never captures. `true` captures. `undefined` captures only when `NODE_ANALYTICS_REQUIRE_CONSENT` is off. The comment says this setting defaults to `true`, so analytics is opt-in by default.
- **Fire-and-forget:** `capture` and `emitAnalyticsEvent` return `void` and must never delay or fail a request. `forget`, unlike `capture`, rejects on failure so the outbox relay can retry it or mark it `dead`.
- **Anonymous users:** unauthenticated traffic all gets `distinctId` `'anonymous'`. Umami still separates visitors by IP and user-agent hash. PostHog does not.
- **`timestamp`:** only PostHog honours it. Umami stamps ingest time, so backfilled events land under the wrong date.
- **Umami user-agent:** Umami discards events that arrive without a `userAgent`.
- **Lazy resolution:** the provider is resolved lazily, so tests can vary the env per case. `shutdownAnalytics` deliberately avoids resolving one, so a typo'd provider name can't crash shutdown.
- **Adding a provider:** one adapter file plus one registry entry.
- **Event ownership:** each event name is shared 1:1 with the frontend namespace and has exactly one emitter, enforced by `tests/cross-cutting/analytics-events.test.ts`.
>>>>>>> core
