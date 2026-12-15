---
source: docker/observability/tempo.config.yaml
source_sha256: 3ff238d8a43cf66c5d5cb384f1fcaa2021a7e0650b9924b53fc6dca13067aff6
context_sha256: 4585ea148077ac89aa6a5d8de57468a1e41241e24baef8873cd8361cb0f27c98
generated_at: 2026-12-14T09:55:32.342610+00:00
model: claude-code:claude-sonnet-5-5
---

# docker/observability/tempo.config.yaml

## Purpose
Configuration for Grafana Tempo, the distributed-trace store in the local observability stack. Tempo doesn't auto-discover ports or storage, so this file defines both. It is a deliberately simple dev setup: a single process, local-disk storage, and real OTLP ingest.

## Key elements
- `server.http_listen_port: 3200` — Tempo HTTP API/UI port inside the container network.
- `distributor.receivers.otlp.protocols` — OTLP receivers:
  - `http` on `0.0.0.0:4318`. The comments say app traces usually arrive this way, via the OTel Collector.
  - `grpc` on `0.0.0.0:4317`, kept enabled for tooling compatibility.
- `backend_worker.compaction.block_retention: 24h` — traces are kept for one day.
- `storage.trace.backend: local` — filesystem backend with no external dependencies.
  - `wal.path: /var/tempo/wal` — write-ahead log that protects in-flight data across restarts.
  - `local.path: /var/tempo/blocks` — final block storage, which the comments say is mounted from a host volume.

## Relationships
- `otel-collector.config.yaml` is the upstream producer. The comments here say traces flow from the OTel Collector to Tempo over OTLP HTTP (port 4318). The collector's exporter endpoint should therefore match the OTLP receiver defined here.

## Notes
- The OTLP receivers bind to `0.0.0.0`, so they are reachable from other containers on the network.
- Retention is 24h and storage is local disk, so this config is for development only.
- The `/var/tempo/wal` and `/var/tempo/blocks` paths must match the container's volume mounts. The mounts are defined outside this file.
