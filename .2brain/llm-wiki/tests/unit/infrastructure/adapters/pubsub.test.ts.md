---
source: tests/unit/infrastructure/adapters/pubsub.test.ts
source_sha256: 3dcda52bc7ded966fb427a2183684fa96735a57506e32ebe95fa0a269f9dab7f
context_sha256: af6541cdedfdff0258550c2be576a3711c143d47c9cb11f76c41f577e0f077d5
generated_at: 2026-12-14T16:17:16.880799+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/pubsub.test.ts

## Purpose
Unit tests for the pub/sub adapter (`@infrastructure/adapters/pubsub`), which passes messages between copies of the app via Redis. The tests guard three behaviors that would otherwise fail silently: publishing fails open (never rejects), channels are prefixed with the cache prefix, and a lost subscriber is reported once while a deliberate stop is not reported as a loss.

## Key elements
- `FakeClient` / `makeClient()`: a fake node-redis client with jest mocks for `on`, `connect`, `publish`, `subscribe`, `close` and `destroy`, plus `isReady` and an `emit(event)` helper. `emit` sets `isReady` to false and fires the listeners registered for that event.
- `clients`: records every client the adapter creates, so cases can check how many were opened and which calls each received.
- `connectResult`, `publishResult`, `subscribeResult`: swappable behaviors that let a case make the next connect, publish or subscribe reject. They are reset in `beforeEach`.
- `jest.mock('redis')`: `createClient` returns a fake client. `jest.mock` of the logger replaces it with silent mocks.
- `freshPubSub()`: calls `jest.resetModules()` and then `require`s the adapter, so each case gets fresh module-scope connection state.
- Test groups:
  - **No Redis configured**: `NODE_REDIS_URL` and `NODE_REDIS_PORT` are unset. A publish opens no connection, and a subscribe resolves `false` with no client.
  - **Publishing**: uses the `staging:notifications` channel. A publish still in flight lands before `close`. A refused connect or publish does not throw, and `stopPubSub()` still resolves.
  - **Subscribing**: subscribes on the prefixed channel with the listener. A second call reuses the live subscriber. A refused subscribe resolves `false` and closes the client. A `terminated` event calls `onLost` once and the next subscribe opens a new client. Closing via `stopPubSub()` does not call `onLost`.

## Relationships
- Tests `src/infrastructure/adapters/pubsub.ts` and exercises `publishMessage`, `subscribeToChannel` and `stopPubSub`.
- Imports `setEnvironment` from `@tests/environment` (the neighbor `tests/support/environment.ts`). It uses it to set `NODE_REDIS_URL`, `NODE_REDIS_CACHE_PREFIX` (`staging`) and `NODE_REDIS_PORT`.

## Notes
- The adapter memoises connections in module scope, so always load it through `freshPubSub()` rather than a top-level import.
- `publishMessage` is called without `await`. Cases await `stopPubSub()` to let the pending publish settle before asserting.
- The "does not report a loss on own close" case makes the mocked `close` emit `terminated`, which simulates the client's own shutdown event.
