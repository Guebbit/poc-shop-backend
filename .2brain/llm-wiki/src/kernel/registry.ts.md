---
source: src/kernel/registry.ts
generated_at: 2026-12-19T11:08:50.384648+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/registry.ts

## Purpose
The module registry: it turns the typed module list in `src/modules.ts` (generated from the module folders via `npm run regenerate`) into a running application. A module is a typed manifest object that declares everything it needs the application to do for it. This file defines the types for those declarations. They let the app tier see every module while infrastructure and kernel code (which may not import `src/modules/*`) still reach module behavior.

## Key elements
- **`ImageTarget`**: a module's image-digest writeback. `writeback(documentId, key, urls)` persists `imageUrl`/`thumbnailUrl` only if the document's `pendingImageKey` still equals `key`. This makes stale or duplicate deliveries a no-op, and it returns whether a document matched. It is registered under `imageTargets` and resolved by the job's `collection` string.
- **`ModuleConsumer`**: a module's own queue consumer, registered under `consumers`. Fields:
  - `queue`: the queue name, one of the generated `WORKER_CHANNELS`.
  - `kind`: a `JobKind`, either `external` (I/O) or `heavy` (CPU/memory), which decides which worker process takes the job.
  - `handler(message)`: a method rather than a property, so each module keeps its own payload type. It returns `true` to ack, returns `false` to park (a permanent rejection), or throws to nack and retry.
  - `schema`: the Zod contract schema; the handler receives the parsed output.
  - `prefetch?`: defaults to 1.
  - `fallbackSweep?`: for work with its own durable rows; it runs while the broker is down. Work without it is held in the `jobs` fallback queue.
- **`TranslatableTarget`**: declares that a collection holds translatable content, keyed under `translatables` by `entityType`. Members: `collection`, `revisionOf`, `cacheTag`, `sourceOf`, `markEdited`, and a required `fieldRules` Zod object.
  - `revisionOf(entityId)` returns the edit counter, or `undefined` if there is no such document. It is read before any translation write and feeds the `ETag`.
  - `sourceOf` returns the default-language text.
  - `markEdited` bumps the entity's version and returns `false` if the document is gone.
  - `fieldRules` is one locale's rules, taken from the owning module's write contract.
- **`PublicEventProjection`**: `{ eventType, data }`, the public webhook-visible event.
- **`PublicEventTarget`**: `toPublicEvent(payload: never)` maps a domain event to a `PublicEventProjection`, or `undefined` to fire nothing. It is keyed under `publicEvents` by domain event name, and the webhook module collects these through `resolvePublicEvents`.
- **`SitemapEntry`**: `{ path, lastmod? }`, a page under `/<locale>/` (`''` is home).
- A sitemap-source declaration (registered under `sitemapSources`) follows in the file. Only its start is visible here, so its details are not covered.
- The file imports `assertModuleConfig` (`@kernel/module-config`) and `markDomainEventsWired` (`@kernel/events`). It also imports types such as `ConfigSlice`, `RateLimitBudget`, `AuditAction`, `ReencryptReport` and `JobKind`. The manifest type and the functions that use them are in the part of the file not shown here.

## Relationships
- `src/app.ts`, `src/app/config.ts`, `src/app/jobs.ts`, `src/app/process-boot.ts` and `src/app/worker-process.ts` are the app-tier files that consume the registry.
  - The `ModuleConsumer` doc says the app tier is what actually calls `consumeFromQueue` for each collected consumer.
  - The other app files' specific usage isn't visible in the shown portion.
- `scripts/docs/generate-jobs.ts`, `jobs-render.ts`, `generate-rate-limit-budgets.ts`, `scripts/contracts/asyncapi-bundles.ts`, and `scripts/ops/prepare-job.ts`, `run-job.ts` and `reapply-erasures.ts` are related through the dependency graph. They likely read module declarations such as jobs, rate-limit budgets and erasures, but this is inferred from file names and the imports (`RateLimitBudget`, `JobKind`).
- `scenarios/support/demo.ts` is also linked in the graph.
- `docs/understand/extension-points.md` and `docs/understand/mechanisms.md` document these mechanisms. The file itself also points to other docs (`docs/understand/modules.md#the-manifest` among them), which are not graph neighbors.

## Notes
- Every registration type exists to get around the same boundary rule: `infrastructure/*` and `kernel/*` code (the image worker, the translation resolver, the webhook publisher, the sitemap builder) may not import `src/modules/*`. Modules register callbacks instead, and the boundary is enforced by `boundaries/dependencies` in `eslint.config.ts`.
- `ModuleConsumer.handler` is deliberately a method and not a property, so per-module payload types survive. `PublicEventTarget.toPublicEvent` takes `never` so any concrete payload function is assignable.
- Consumers are declarations, not calls. A module's `module.ts` must not call `consumeFromQueue` itself, because that would run on import, before the app knows whether the broker is enabled.
- `fieldRules` is required, so a module can't compile without answering for it.
