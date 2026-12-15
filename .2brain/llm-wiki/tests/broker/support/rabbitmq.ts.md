---
source: tests/broker/support/rabbitmq.ts
source_sha256: 4693bf612496d58a4705654153c5131975f6a5373c0bdcc9a8055058464b6379
context_sha256: 77e8182fc606bf87aad430cc7def8c838b256836057b39c23d29f1030ecde4d3
generated_at: 2026-12-14T15:16:51.178532+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/broker/support/rabbitmq.ts

## Purpose
Test support that gives the broker suite a RabbitMQ to publish to, plus a management-API handle to inspect and disrupt it. It either uses an already-listening broker (CI) or starts a throwaway container, and isolates each run in its own freshly created virtual host. The adapter's queue and exchange names are fixed, so a shared broker that remembered a previous run would answer `PRECONDITION_FAILED`.

## Key elements
- `startRabbitMq()`: entry point. Resolves a `TestRabbitMq`. Rejects with an explanatory error if neither `NODE_TEST_RABBITMQ_URL` nor a container engine is available (the suite deliberately refuses to skip).
- `TestRabbitMq`: `{ url, vhost, managementUrl, management, stop }`. `url` is the AMQP URL of the run's own vhost. `stop` deletes the vhost, then stops the container if this run started one.
- `ManagementApi`:
  - `queue(name)` returns the declared definition as a `ManagedQueue`.
  - `dropConnections()` closes every connection on the run's vhost from the broker side and returns how many it closed.
- `ManagedQueue`: narrowed view of `GET /api/queues/{vhost}/{name}`: `type`, `durable`, `arguments`, `messages_ready`, `messages_unacknowledged`.
- Internal helpers:
  - `image()`: reads the image from `compose.override.yaml` (service `queue`) via `composeImage`, overridable with `NODE_TEST_RABBITMQ_IMAGE`.
  - `call()`: `fetch` against `/api…` with Basic auth built from the URL's credentials.
  - `jsonOrThrow()`: parses a response body, rejecting on a non-OK status.
  - `waitForBroker()`: retries an AMQP connect for up to 90s.
  - `createVhost()`: creates the vhost and grants the user full rights on it.
  - `listConnections()` / `closeAll()`: back `dropConnections`.
  - `managementFor()`: builds the vhost-scoped `ManagementApi`.

## Relationships
- Imports `composeImage` from `tests/support/compose-image.ts` to look up the management image.
- Imports `retryUntil` from `tests/support/eventually.ts` to poll for broker readiness.
- Imports `containerEngine`, `containerEngineAvailable` and `startContainer` from `tests/support/container-engine.ts` to start and stop the container, exposing ports 5672 and 15672.
- Consumed by the broker suites `tests/broker/live-broker.test.ts`, `tests/broker/queue-broker.test.ts` and `tests/broker/worker-shutdown.test.ts`, which run against the returned vhost URL.
- `src/infrastructure/adapters/logger.ts` is a graph neighbor, but this file does not import it.

## Notes
- Environment:
  - `NODE_TEST_RABBITMQ_URL` takes precedence, and no container is started when it is set.
  - `NODE_TEST_RABBITMQ_MANAGEMENT_URL` is optional. When unset, the management URL is the same host on port 15672 (or the container's mapped port), using the AMQP URL's credentials.
  - `NODE_TEST_RABBITMQ_IMAGE` overrides the image.
- The tests use the management image, not production's `rabbitmq:4-alpine`. The management plugin is needed to read queue arguments and to drop connections. The broker itself is the same.
- The vhost is named `broker-test-<8 hex chars>`.
- `stop()` swallows errors from the vhost deletion, then stops the container.
- The management API reports connections on its stats interval (5s by default). `dropConnections()` therefore polls every 500ms, for up to 20s, until at least one connection is listed.
- `fetch` refuses credentials embedded in a URL, so they are sent as a Basic `authorization` header.
- The default credentials are `guest:guest`.
