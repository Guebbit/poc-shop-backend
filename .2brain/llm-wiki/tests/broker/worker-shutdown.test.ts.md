---
source: tests/broker/worker-shutdown.test.ts
source_sha256: a6cbd507d99fd8b1cfc4198df33082fcc861f4bcd2b5f1709931240ca7ccc90e
context_sha256: a867568840d8d767f92bcbe93d4f7a736420388b656791647f0d848dcdc41df3
generated_at: 2026-12-14T15:17:12.264173+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/broker/worker-shutdown.test.ts

## Purpose
An integration test for the worker's graceful shutdown. It spawns `src/worker.ts` as a real process, as a kubelet would. It sends SIGTERM while the worker is running a mail job (`worker.email.send`). It then checks that the job finishes and is acked, nothing is left on the broker, and the process exits 0 inside the grace period. The signal handler, `stop` and `process.exit` cannot be exercised under jest in-process, hence the real process. The slow job is simulated by a fake SMTP server that withholds its final answer, so no demo code lives in `src/`.

## Key elements
- **Constants**: `READY_MARKER` ("Worker listening on port") and `SIGNAL_MARKER` ("starting graceful shutdown") are log lines the test waits for. `GRACEFUL_SHUTDOWN_TIMEOUT_MS` is 30 s and `SHUTDOWN_DELAY_MS` is 500 ms (the lame-duck delay). The `MANAGEMENT_STATS_*` constants size the polling window for RabbitMQ management counters, which lag. `MAIL_QUEUE` is `worker.email.send`.
- **`jest.setTimeout(180_000)`**: booting two processes and waiting on broker stats is slow.
- **`broker` / `smtp`**: the throwaway RabbitMQ and held SMTP server. `beforeAll` starts them and `afterAll` stops them.
- **`Worker` interface and `workers` array**: a spawned child, marker counters for the ready and signal lines, and captured output. `afterEach` stops every worker the case started.
- **`waitFor(check, what, timeoutMs)`**: wraps `retryUntil` and rejects with a descriptive "Timed out waiting for…" error.
- **`bootWorker(consumersAfterBoot)`**:
  - Spawns `node --import tsx src/worker.ts` with an environment pointing at the test broker, mongod and SMTP server.
  - Sets the shutdown delay and grace timeout.
  - Waits for the ready line, then polls the broker until the mail queue has the expected number of consumers.
  - On failure, includes the worker's output in the error.
- **`consumersOnMailQueue()`**: reads the consumer count live through a passive `checkQueue` on a fresh amqplib connection.
- **`publishMailJob()`**: publishes an `account.reset-request` mail job through a raw confirm channel, in the adapter's envelope format.
- **Test case**: "finishes the job, acks it, leaves nothing on the broker and exits 0 inside the grace period". It boots worker A, publishes the job, and waits for the SMTP server to hold it. It then boots worker B (the replacement) and sends SIGTERM to A. The remaining steps follow the file header: release the SMTP answer after the signal and the lame-duck delay, then check the exit code, the queue state and the single send.

## Relationships
- `tests/broker/support/rabbitmq.ts`: `startRabbitMq()` provides the throwaway broker, whose connection URL is passed to the workers and to amqplib. It needs the management plugin.
- `tests/broker/support/held-smtp.ts`: `startHeldSmtp()` provides the fake SMTP server. Its port is given to the worker, and the test waits on it to learn that the mail job is being held.
- `tests/support/spawned-app.ts`: provides `bootableEnvironment`, `createMarkerCounter`, `freePort` and `stopChild`. `stopChild` sends the signal and returns the exit promise.
- `tests/support/eventually.ts`: `retryUntil` is the polling primitive.
- `tests/support/paths.ts`: `REPO_ROOT` is the spawn working directory.
- `src/infrastructure/adapters/logger.ts`: no direct import is visible. The log lines the test matches on come from the worker's shutdown and boot code.

## Notes
- The ready line is logged before the consumer is bound, and a job published in that gap would be dropped. `bootWorker` therefore waits on the broker's consumer count, not just the log line.
- Worker A must boot alone so it is the only consumer. B boots only after the job is in flight.
- It spawns `node --import tsx` rather than `npx tsx`, so the signalled pid is the worker itself and gets exactly one SIGTERM.
- The grace period is 30 s rather than the default 15 s. `stopQueue` waits for running jobs 20 % of it (6 s), leaving margin on slow runners.
- Management API counters lag (RabbitMQ's default interval is 5 s, and quorum queue stats lag about two intervals). The test polls for up to 20 s for that reason.
- SMTP runs without TLS, so `NODE_SMTP_REQUIRE_TLS` is set to `false`. `NODE_METRICS_TOKEN` must be a long, non-placeholder value because `NODE_ENV=development` rejects short ones.
- The mongod URI is read from the `NODE_TEST_MONGO_URI` environment variable, which the broker jest config's global setup provides.
- The file header references a broker-testing doc section, "the worker shutdown case".
