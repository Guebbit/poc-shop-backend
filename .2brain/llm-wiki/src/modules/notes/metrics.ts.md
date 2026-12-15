---
source: src/modules/notes/metrics.ts
source_sha256: e6b489ac51836f015cc0039d780adb9d86e604c919aab88df3ff0e502cfeaa97
context_sha256: fdefa09f97df5a2e6f3b8cc3a76b92ac0649e3316cfd173d1cb67064e03e2a33
generated_at: 2026-12-14T12:59:57.080840+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/metrics.ts

## Purpose
Declares the Prometheus counters owned by the notes module and registers them on the shared metrics registry. It currently holds one counter, which tracks how many notes have been created. The file header calls this "the one number that says whether anyone is using the module at all."

## Key elements
- `noteCreatedTotal`: a `prom-client` `Counter` exported for use elsewhere.
  - Metric name: `note_created_total`.
  - Help text: `Total notes created.`
  - It is registered only on `metricsRegistry`, through `registers: [metricsRegistry]`.

## Relationships
- `src/infrastructure/observability/metrics-registry.ts`: provides `metricsRegistry`, which the counter is registered on. The import uses the `@infrastructure/...` alias.
- `src/modules/notes/services/crud.ts`: the file header mentions an `.inc()` call. That call is presumably in the notes CRUD service, which would import `noteCreatedTotal`. This file does not show the call itself.

## Notes
- Naming follows the Prometheus convention `<domain>_<subject>_total` for counters.
- The header says to delete the file if the module counts nothing, and to drop the `.inc()` call along with it.
- The header links to `docs/understand/observability-layer.md#the-layer-in-one-table`.
