---
source: src/infrastructure/adapters/pubsub.ts
source_sha256: f089a5c046cd2474c1cf99b20e93c5490f6964d4d6035eab565562bd1fcbcf8d
context_sha256: 8b15018c866abeb46ddc9a73219feee9611f37b7841483ac77bf7d23fb6333d3
generated_at: 2026-12-14T10:51:32.916317+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/pubsub.ts

## Purpose
Redis pub/sub between app processes: one process publishes a message and every process subscribed to that channel receives it. It is fail-open. With no Redis configured or an unreachable one, publishes are dropped, subscriptions never arrive, and callers keep working from their own process's state. It uses the cache Redis (`NODE_REDIS_URL`), not the rate-limit instance, and keeps two connections per process: a subscribing client can't run other commands, so publishing gets its own.

## Key elements
- `publishMessage(channel, message)` is fire-and-forget. It publishes on the prefixed channel through the shared publisher connection. A failure is logged once through `reportUnavailable` and dropped. Each in-flight publish is tracked in a `publishing` set.
- `subscribeToChannel(channel, onMessage, onLost)` makes sure the process is subscribed. It memoises one `ManagedConnection` per channel and resolves `true` if a subscription is live, or `false` if Redis is off or unreachable. It is called on demand, not at boot.
- `stopPubSub()` sets a `stopping` flag, waits for in-flight publishes, stops all subscribers, clears the map, then stops the publisher. It is safe to call when nothing was opened.
- `publisher` is a `manageConnection` instance dedicated to outgoing messages.
- `subscriberConnection(...)` builds a per-channel managed connection. It connects, subscribes, and on the node-redis `terminated` event calls `connection.forget()`, logs a warning, and invokes `onLost`.
- `openClient(onError)` creates and connects a client with an `error` listener attached, since node-redis crashes the process on an unhandled `error`.
- `channelKey(name)` returns `${NODE_REDIS_CACHE_PREFIX}:${name}`, so staging and production sharing a Redis don't hear each other.
- `isPubSubEnabled()` is true when a Redis URL is configured. The cache kill switch does not apply.

## Relationships
- Depends on `redis.ts` for `configuredRedisUrl`, `createRedisClient`, `closeRedisClient` and the `RedisClient` type. It depends on `config.ts` for `redisConfig()` (the channel prefix), on `logger.ts` for the subscriber-lost warning, and on `managed-connection.ts` for `manageConnection` and `ManagedConnection`, which supply the connect/recover/stop lifecycle.
- `src/modules/notifications/services/stream.ts` is the notification streaming service, and its unit test is `stream.test.ts`. The file's header links to the notifications docs on live messages between copies.
- `server-lifecycle.ts` handles runtime shutdown, and `shutdown-infra.test.ts` covers it. `stopPubSub` is the shutdown hook for this module.
- `scripts/ops/run-job.ts` (tested by `run-job.test.ts`) and `tests/replicas/support/write-notification.ts` are related in the dependency graph.
- `tests/unit/infrastructure/adapters/pubsub.test.ts` is the module's own unit test.

## Notes
- A lost subscriber is not reconnected on a timer. It reports the loss once via `onLost`, and the next `subscribeToChannel` call opens a fresh connection. Messages published while it was down are lost, because pub/sub stores nothing.
- Each subscription keeps the listeners from its first call. Later calls with the same channel reuse the existing connection, and their `onMessage` and `onLost` are ignored.
- The `stopping` flag stops deliberate closes during shutdown from being reported as a loss.
- If a `SUBSCRIBE` is refused, the just-opened client is closed before the error is rethrown, so the handle doesn't leak.
- Connections are rebuilt per attempt, and a client that never finished connecting is not kept.
