---
source: src/infrastructure/persistence/command-metrics.ts
source_sha256: 38708186f7ef3cfa5da6eb272357ce5eb99e73595c9cedd77b5c56946d2f5b65
context_sha256: 44998f4fadbb0819cd3864fc3cb4f299108207d196932ad1887b367bd0d87e1c
generated_at: 2026-12-14T11:11:12.459355+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/command-metrics.ts

## Purpose
Exposes a Prometheus histogram of database command latency, fed by the MongoDB driver's own command-monitoring events. Because the driver sees every command regardless of caller (repository method, direct `Model.updateOne`, aggregate), nothing is double-counted or missed. The `GET /observability/metrics/overview` endpoint reads this histogram's `_count` by name.

## Key elements
- **`databaseOperationDuration`**: a `prom-client` `Histogram` registered on `metricsRegistry`. Its config comes from `histogramConfig(infrastructureMetricData.databaseOperationDuration)`. Labels are `collection`, `operation` and `outcome` (`success` or `error`). The name follows OpenTelemetry database semantic conventions.
- **`observeDatabaseCommands(connection)`**: attaches `commandStarted`, `commandSucceeded` and `commandFailed` listeners to the connection's MongoDB client. It is idempotent.
- **`collectionOf(event)`**: private helper. It returns the string value under the command's own name (e.g. `{ find: 'notes' }`). For `getMore` it falls back to `command.collection`. If neither is a string it returns `'none'`.
- **`PendingCommand`**: private interface holding the `collection` and `operation` captured at start.
- **`observed`**: a module-level `WeakSet` of clients already being listened to.

## Relationships
- **`src/infrastructure/observability/metrics-registry.ts`**: supplies `metricsRegistry`, where the histogram is registered.
- **`src/infrastructure/observability/metric-config.ts`**: supplies `histogramConfig`, which builds the histogram options.
- **`src/infrastructure/runtime/database.ts`**: opens the connection. It must enable `COMMAND_MONITORING`, or no events fire.
- **`src/modules/observability/tests/unit/metrics-overview.test.ts`**: covers the overview metrics that read this histogram's `_count`.
- **`tests/integration/persistence/command-metrics.test.ts`**: integration test for this module.
- **`tests/support/database.ts`** and **`tests/unit/infrastructure/runtime/database.test.ts`**: related test support and database runtime tests.

## Notes
- Pending commands are keyed by the driver's `requestId`. Entries are removed on both success and failure, so the map holds only in-flight commands.
- The driver's `event.duration` is in milliseconds. The code divides it by 1000 before observing, so the histogram records seconds.
- A finish event with no matching start entry is silently ignored.
- Commands that target no collection (`hello`, `endSessions`, `commitTransaction`) are labelled `collection="none"`.
- The `observed` guard is keyed on the client, so calling `start()` again does not add a second listener.
