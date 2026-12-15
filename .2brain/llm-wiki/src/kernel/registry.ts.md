---
source: src/kernel/registry.ts
generated_at: 2026-12-14T11:21:36.445241+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/registry.ts

## Purpose
The module registry: the kernel-level contract that turns the generated module list in `src/modules.ts` into a running application. A module is a typed value (a manifest) declaring everything it needs the application to do for it. This file defines the target and consumer interfaces a manifest can register, so that infrastructure and kernel code can work with modules without importing `src/modules/*`.

## Key elements
- **`ImageTarget`**: a `writeback(documentId, key, urls)` callback the image digest pipeline calls to persist `imageUrl`/`thumbnailUrl`. It writes only if the document still names `key` as its `pendingImageKey`, so stale or duplicate deliveries do nothing. It returns whether a document matched. It is registered under `imageTargets`, and the worker resolves it by the job payload's `collection`.
- **`ModuleConsumer`**: a module's own queue consumer, registered under `consumers`. Fields:
  - `queue`: a name from `WORKER_CHANNELS`.
  - `kind`: a `JobKind`, `external` (I/O) or `heavy` (CPU/memory), which decides the worker process.
  - `handler(message)`: returns `true` to ack and `false` to park (permanent rejection). Throwing nacks and retries. It is declared as a method so each module keeps its own payload type.
  - `schema`: a Zod contract schema, and the handler receives the parsed output.
  - `prefetch?`: defaults to 1.
  - `fallbackSweep?`: for work with its own durable row, such as webhook deliveries. It runs while the broker is down. Work without it is held in the `jobs` fallback queue.
- **`TranslatableTarget`**: a declaration that a collection holds translatable content, keyed under `translatables` by `entityType`. Members:
  - `collection`
  - `revisionOf`: the version used for the ETag, or `undefined` when no such document exists.
  - `cacheTag`
  - `sourceOf`: the default-language text.
  - `markEdited`: bumps the entity's version.
  - `fieldRules`: a required `ZodObject` of per-locale field rules.
- **`PublicEventProjection`**: `{ eventType, data }`, a public webhook-visible event.
- **`PublicEventTarget`**: `toPublicEvent(payload: never)` maps a domain event to a `PublicEventProjection`, or to `undefined` to fire nothing. It is registered under `publicEvents` by domain event name. The webhook module subscribes to these generically through `resolvePublicEvents`.
- **`SitemapEntry`**: `{ path, lastmod? }`, a page under `/<locale>/` (`''` is the home page).
- A sitemap-source declaration, registered under `sitemapSources`. Its definition is cut off in the excerpt I was given.
- The file also imports `assertModuleConfig`, `markDomainEventsWired`, `ConfigSlice`, `Config`, `RateLimitBudget`, `AuditAction`, `ReencryptReport` and Express's `Router`. The excerpt does not show how they are used.

## Relationships
- `src/infrastructure/adapters/job-kinds.ts`: supplies the `JobKind` type used by `ModuleConsumer`'s `kind` field.
- `src/app/workers.ts`: the file's own comments say it calls `consumeFromQueue` for each registered consumer. `src/app/worker-process.ts`, `src/app/jobs.ts` and `src/app/process-boot.ts` are also graph neighbors, likely because they use the registry to select or boot workers.
- `src/app.ts` and `src/app/config.ts`: app-tier files that consume the registry. The excerpt doesn't show how.
- `scripts/docs/*`, `scripts/ops/*` (`prepare-job`, `run-job`, `reapply-erasures`), `scripts/contracts/asyncapi-bundles.ts` and `scenarios/support/demo.ts` are graph neighbors that depend on the registry. The visible part of the file doesn't show how each one uses it.

## Notes
- Modules cannot be imported from infrastructure or kernel code (enforced by `boundaries/dependencies` in `eslint.config.ts`). Each interface here exists to work around that boundary, which is why a module registers a declaration instead.
- The image worker (`infrastructure/adapters/image.worker.ts`) is the consumer of `ImageTarget`, and `kernel/translation.ts` consumes `TranslatableTarget`. The webhook module consumes `PublicEventTarget`. None of these are direct graph neighbors of this file.
- `PublicEventTarget.toPublicEvent` takes `never` as its payload. A function typed for one concrete payload is assignable to that slot, so the owning module keeps full type safety.
- `fieldRules` is required, so a module that declares a translatable target cannot compile without answering.
- The module list in `src/modules.ts` is generated from the module folders with `npm run regenerate`.
- More documentation is in `docs/understand/modules.md#the-manifest`.
