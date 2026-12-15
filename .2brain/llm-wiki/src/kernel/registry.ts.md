---
source: src/kernel/registry.ts
source_sha256: e7502b97e701b17d04ff8ff380e393414904c0f9f3a02d8068cc9e2045f81c89
context_sha256: f457bc1de43a345d4103a7dba489390ad2fc387dc75397bbca3ba6069099da5e
generated_at: 2026-12-15T06:07:05.092984+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/registry.ts

## Purpose
The module registry: it turns the typed module list in `src/modules.ts` into a running application. A module is a typed manifest object that declares everything it needs the application to do for it. This file defines the types for those declarations. The list is generated from the module folders (`npm run regenerate`), so enabling a domain means adding its folder.

## Key elements
Each interface below is a way for a module to register something under a key on its manifest. Infrastructure and kernel code can't import `src/modules/*`, so the app tier collects these declarations and acts on them. The listed interfaces are the ones visible in the portion of the file shown here.

- **`ImageTarget`** (manifest key `imageTargets`): has a `writeback(documentId, key, urls)` method. The image digest worker (or the no-broker inline fallback) calls it to persist `imageUrl` and `thumbnailUrl`. It writes only if the document still names `key` as its `pendingImageKey`, so stale or duplicate deliveries are no-ops. It returns whether a document was updated.
- **`ModuleConsumer`** (manifest key `consumers`): a module's own queue consumer.
  - `queue`: a name from `WORKER_CHANNELS`.
  - `kind`: a `JobKind`, either `external` (I/O) or `heavy` (CPU or memory). It decides which worker process takes the job.
  - `handler`: returns `true` to ack, returns `false` to park (a permanent rejection), and throws to nack and retry. It is declared as a method so each module keeps its own payload type.
  - `schema`: a Zod schema for the messages. The handler receives the parsed output.
  - `prefetch?`: defaults to 1.
  - `fallbackSweep?`: for work with its own durable rows (such as webhook deliveries). The worker runs it while the broker is down.
- **`TranslatableTarget`** (manifest key `translatables`, keyed by `entityType`): lets the translation resolver validate and cache-invalidate a module's collection.
  - `collection`
  - `revisionOf`: returns the entity's edit counter, or `undefined` if there is no such document. It is the basis of the `ETag`.
  - `cacheTag`
  - `sourceOf`: returns the default-language text of the translatable fields, and accepts an optional session.
  - `markEdited`: stamps the document as edited so its version moves. It returns `false` if the document is gone.
  - `fieldRules`: a required Zod object of per-locale field rules. Its keys are the translatable fields.
- **`PublicEventProjection`**: `{ eventType, data }`, the webhook-visible form of a domain event.
- **`PublicEventTarget`** (manifest key `publicEvents`, keyed by domain event name): has `toPublicEvent(payload: never)`, which returns a projection or `undefined`. The webhook module subscribes to these generically through `resolvePublicEvents`.
- **`SitemapEntry`**: `{ path, lastmod? }`. The path is under `/<locale>/`, and `''` is the home page.
- A sitemap-source declaration (manifest key `sitemapSources`) starts at the end of the visible portion. Its details are not shown here.

The file imports `assertModuleConfig`, `markDomainEventsWired`, `ConfigSlice`, `Config`, `RateLimitBudget`, `AuditAction`, `ReencryptReport` and `JobKind`. The visible portion doesn't show how they are used, so the manifest type and the functions that resolve these declarations are not covered here.

## Relationships
- `src/infrastructure/adapters/job-kinds.ts`: provides the `JobKind` type used by the `kind` field of `ModuleConsumer`.
- `src/app/workers.ts`: per the doc comments, it collects `consumers` and calls `consumeFromQueue` for each one.
- `src/app/worker-process.ts` and `src/app/jobs.ts`: they sit in the same worker and job area as `consumers`. The visible portion doesn't show how they use this file.
- Other neighbors (`src/app.ts`, `src/app/config.ts`, `src/app/process-boot.ts`, the `scripts/*` files and `scenarios/support/demo.ts`): they are in its dependency graph. The visible portion doesn't show how they use it.

## Notes
- The registry pattern exists to enforce the module boundary rules (`boundaries/dependencies` in `eslint.config.ts`). Infrastructure and kernel code can't import `src/modules/*`, so modules register declarations instead.
- `ModuleConsumer.handler` is declared as a method so each module keeps its own payload type. `PublicEventTarget.toPublicEvent` uses a `never` parameter for a similar reason, and concrete payload functions are still assignable to it.
- `fieldRules` is required, so a module that has a `translatables` entry can't compile without answering the question of which fields are translatable.
- Registering a consumer doesn't start it. `src/app/workers.ts` decides whether the broker is enabled before consuming.
