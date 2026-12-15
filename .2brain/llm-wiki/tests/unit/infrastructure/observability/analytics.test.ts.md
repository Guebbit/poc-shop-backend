---
source: tests/unit/infrastructure/observability/analytics.test.ts
source_sha256: 812c27e25b2b776b795c85ea9f8ac6826d3d9f27db0546720d1379677cbc5cae
context_sha256: 202dda07b7425d430701a1da7db4ddb2776a9da588605f701092a173a9da90f8
generated_at: 2026-12-14T16:27:20.062853+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/observability/analytics.test.ts

## Purpose
Unit tests for the analytics provider port in `src/infrastructure/observability/analytics/` and its three implementations (umami, posthog, none). Controllers emit events fire-and-forget and never see failures, so the tests assert on what a provider actually sends (the wire payload) instead of on return values. The Umami cases also pin behaviour found against a live umami 3.5.0: events whose `User-Agent` its bot check flags are silently discarded while the response is still `200`.

## Key elements
- **Mocks**
  - `posthog-node` is mocked. `PostHog` is a mock class whose instances expose `mockCapture` and `mockShutdown`.
  - `@infrastructure/adapters/logger` is mocked, with `mockLoggerWarn` and `mockLoggerDebug` capturing `warn` and `debug` calls.
  - `globalThis.fetch` is replaced with a `jest.fn` resolving `{ ok: true, status: 200 }` before each test.
- **Helpers**
  - `configureUmami()` and `configurePostHog()` set the env vars that select and configure each provider.
  - `clearAnalyticsEnvironment()` unsets every analytics variable and sets `NODE_ANALYTICS_REQUIRE_CONSENT` to `'false'`.
  - `settle()` waits one `setImmediate` tick so the fire-and-forget fetch chain can finish.
  - `sentRequest()` decodes the first `fetch` call into `{ url, headers, body }`, typed by `JsonPayload`.
- **`beforeEach`** calls `resetAnalyticsProvider()`, clears the environment and the mocks, and installs the fetch mock.
- **`describe('resolveAnalyticsProvider')`**
  - Defaults to `umami`.
  - Selects `umami`, `posthog` or `none` from `NODE_ANALYTICS_PROVIDER`.
  - Memoises the choice until `resetAnalyticsProvider()` is called.
  - Throws on an unknown name with the message `Unknown NODE_ANALYTICS_PROVIDER: "umamii". Allowed: umami, posthog, none.`
- **`describe('the umami provider')`**
  - Posts to `<host>/api/send`.
  - Bounds the request with `AbortSignal.timeout`, checked by spying on it and requiring a value above 0 and below 60,000 ms.
  - Tolerates a trailing slash on the host.
  - Falls back from `NODE_UMAMI_INGEST_HOST` to `NODE_UMAMI_HOST`.
  - Sends the website id and the event name, with type `event`.
  - Always sends a non-bot `User-Agent`, `Mozilla/5.0 Umami/${process.version}`, unless the caller supplies one, which is forwarded.
  - Forwards `clientIp` as `X-Forwarded-For`, and omits that header when there is no address.
  - Never sends the account id (`distinctId`); the body contains no `user_id`.
- The visible part of the file ends partway through the Umami cases (the next one concerns the trace id). The describe-block comments also mention a "consent gate" block and PostHog cases.

## Relationships
- Imports `resolveAnalyticsProvider`, `resetAnalyticsProvider`, `emitAnalyticsEvent`, `buildAnalyticsBase`, `shutdownAnalytics` and the `AnalyticsEvent`/`AnalyticsEventInput` types from `src/infrastructure/observability/analytics/index.ts`, which is the code under test.
- Uses `accountAnalyticsEvents` (`src/modules/account/analytics.ts`) and `notesAnalyticsEvents` (`src/modules/notes/analytics.ts`) as real event names. The tests use real names so the events are ones the app can emit.
- Imports `callerAs` and `strangerCaller` from `tests/support/callers.ts`.
- Uses `setEnvironment` from `tests/support/environment.ts` (imported via the `@tests/environment` alias) to set and unset the provider env vars.

## Notes
- Event emission is fire-and-forget. The Umami cases read `fetch.mock.calls[0]` synchronously, because the request is issued on emit. Use `settle()` when asserting on work that follows the response.
- `NODE_ANALYTICS_REQUIRE_CONSENT` is forced to `'false'` for every case except the dedicated consent-gate block. The real default is `true`.
- Jest fake timers do not fire `AbortSignal.timeout`, so the timeout test inspects a pass-through spy on it instead of advancing time.
- The `posthog-node` mock is reached with `require` (with an eslint-disable) because the mocked class has to come from jest's module registry.
