---
source: src/modules/observability/services/index.ts
source_sha256: c29e926683bb9e4b12f65a8db942bfe42e46eaeb8cec06111c851ea6175b6299
context_sha256: ffe69fe419f430d1717247813ba11b653d9c15b9157d1b51002a9948316e6032
generated_at: 2026-12-14T13:14:50.461655+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/services/index.ts

## Purpose
Barrel file for the observability module's services. It gathers the service functions into a single `observabilityService` object, so the rest of the codebase uses one entry point instead of importing each service file.

## Key elements
- **`observabilityService`**: the exported object. It holds these members:
  - `buildObservabilityPayload` and `streamObservabilityMetrics` (from `stream.ts`): the live SSE feed.
  - `buildObservabilityHealth` (from `health.ts`): the full `GET /observability/health` payload.
  - `jobHealth` (from `job-health.ts`): the lease side of health.
  - `dependencyHealth` and `overallStatus` (from `dependency-health.ts`): the adapter side of health, plus an overall status.
  - `processSnapshot` (from `process-snapshot.ts`): the shared process reader.
  - `queueHealth` (from `parked-jobs.ts`): the queue side of health.
  - `readFigures` (from `figures.ts`): totals that other modules add to the overview.
- **Type re-exports**: `DependencyHealth`, `ProcessMemorySnapshot` and `ProcessSnapshot`.

## Relationships
- Imports and re-publishes `stream.ts`, `health.ts`, `job-health.ts`, `dependency-health.ts`, `parked-jobs.ts`, `process-snapshot.ts` and `figures.ts`. It adds no logic of its own.
- Per its doc comment, `health.ts` is built from `job-health.ts`, `dependency-health.ts` and `parked-jobs.ts`. `process-snapshot.ts` is the one process reader shared by every payload in the module.
- The observability controllers (`get-observability-events.ts`, `get-observability-health.ts`, `get-observability-metrics-overview.ts`), the module's `index.ts` and the `get-observability-events` unit test are graph neighbors of this file. The file itself only declares the service object.
