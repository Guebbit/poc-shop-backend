---
tags:
  - 2brain
  - 2brain/arch
  - project/target-repo
type: architecture
component: Contract_Fragment_Artifact_Verification_Layer
---

```mermaid
graph LR
    Generator_Fragment_Schemas_Pipeline_Safety_Guards["Generator Fragment Schemas & Pipeline Safety Guards"]
    Image_Media_Storage_Adapter["Image & Media Storage Adapter"]
    Kernel_Registry_Resolution_Cross_Cutting_Infrastructure["Kernel Registry Resolution & Cross-Cutting Infrastructure"]
    Generator_Fragment_Schemas_Pipeline_Safety_Guards -- "Emits generated image rule data consumed by storage adapter at runtime" --> Image_Media_Storage_Adapter
    Generator_Fragment_Schemas_Pipeline_Safety_Guards -- "Build pipeline invokes kernel resolution functions to assemble consolidated specs" --> Kernel_Registry_Resolution_Cross_Cutting_Infrastructure
    Image_Media_Storage_Adapter -- "calls" --> Generator_Fragment_Schemas_Pipeline_Safety_Guards
    Kernel_Registry_Resolution_Cross_Cutting_Infrastructure -- "Resolves ImageTargets and injects writeback resolver into image worker at boot (inverted port)" --> Image_Media_Storage_Adapter
```

## Details

Defines the structural building blocks that every generator step emits or consumes: OpenAPI section fragments, authorization rule sets, declared tags, and the marker-block protocol that delimits generated regions inside otherwise hand-written documentation pages. Also provides the run-with-timeout guard that wraps every external command invocation so a hung generator cannot stall the pipeline, and the check-generated-fresh verification that confirms an artifact on disk matches what its sources would produce. The kernel registry resolution functions (resolveFigures, resolveLanguageNeutralReads) supply the module-descriptor data that fragment assemblers read. This layer is the vocabulary of the build: it does not orchestrate, it defines the shapes.

### Generator Fragment Schemas & Pipeline Safety Guards
Defines the structural building blocks that every generator step emits or consumes. The fragments.ts module is the single door through which build steps read a module's openapi.yaml, authorization.yaml, authorization-roles.yaml, frontend-links.yaml, and cookies.yaml — each reader returns a typed fragment so no step declares a throwaway type. The marker-block.ts module provides the marker protocol that lets doc generators replace only their own generated region inside an otherwise hand-written page. The run-with-timeout.ts guard wraps every execFileSync invocation with a 5-minute kill signal. The check-generated-fresh.ts hook re-runs regenerate --no-sync inside a scratch export and refuses a commit whose generated files are stale. The kernel registry functions resolveFigures and resolveLanguageNeutralReads supply the module-descriptor data that fragment assemblers and the metrics module consume.

**Related Classes/Methods**: _None_

**Source Files:**

- `scenarios/personas-schema.ts`
  - `scenarios.personas-schema.personasSchema.accounts.PERSONA_NAMES.map() callback` (L50-L50) - Function
- `scenarios/support/doubles/payments/levers.ts`
  - `scenarios.support.doubles.payments.levers.REFUND_FAILURE_BODY.orderId.refine('not an order id') callback` (L29-L29) - Function
  - `scenarios.support.doubles.payments.levers.DISPUTE_BODY.orderId.refine('not an order id') callback` (L40-L40) - Function
- `scripts/contracts/fragments.ts`
  - `scripts.contracts.fragments.DeclaredTag` (L19-L26) - Interface
  - `scripts.contracts.fragments.DeclaredSection` (L38-L43) - Interface
  - `scripts.contracts.fragments.OpenApiFragment` (L49-L60) - Interface
  - `scripts.contracts.fragments.AuthorizationRule` (L82-L89) - Interface
  - `scripts.contracts.fragments.AuthorizationSet` (L92-L99) - Interface
  - `scripts.contracts.fragments.AuthorizationFragment` (L102-L109) - Interface
- `scripts/contracts/run-with-timeout.ts`
  - `scripts.contracts.run-with-timeout.CommandTimeoutError` (L10-L10) - Class
- `scripts/docs/marker-block.ts`
  - `scripts.docs.marker-block.MarkerBlock` (L19-L26) - Interface
  - `scripts.docs.marker-block.MarkerPageOptions` (L29-L42) - Interface
- `scripts/hooks/check-generated-fresh.ts`
  - `scripts.hooks.check-generated-fresh.stale.map() callback` (L47-L47) - Function
- `scripts/security/zammad-advisories.ts`
  - `scripts.security.zammad-advisories.then() callback` (L30-L46) - Function
  - `scripts.security.zammad-advisories.then() callback.exposed.map() callback` (L37-L37) - Function
  - `scripts.security.zammad-advisories.then() callback.unreadable.map() callback` (L42-L42) - Function
- `src/infrastructure/adapters/cache.ts`
  - `src.infrastructure.adapters.cache.then() callback.cacheTags.map() callback.then() callback` (L382-L382) - Function
  - `src.infrastructure.adapters.cache.invalidateCacheTagsLogged` (L418-L433) - Class
  - `src.infrastructure.adapters.cache.invalidateCacheTagsLogged.then() callback` (L419-L433) - Function
  - `src.infrastructure.adapters.cache.ClearCacheResult` (L442-L453) - Interface
- `src/infrastructure/adapters/filesystem.ts`
  - `src.infrastructure.adapters.filesystem.deleteFile` (L52-L64) - Class
  - `src.infrastructure.adapters.filesystem.deleteFile.toolkitDeleteFile() callback` (L54-L63) - Function
- `src/infrastructure/adapters/image-store.ts`
  - `src.infrastructure.adapters.image-store.ImageStore.quarantine` (L61-L61) - Method
  - `src.infrastructure.adapters.image-store.ImageStore.readQuarantined` (L70-L70) - Method
  - `src.infrastructure.adapters.image-store.ImageStore.removeQuarantined` (L81-L81) - Method
  - `src.infrastructure.adapters.image-store.filesystemImageStore.quarantine` (L231-L241) - Method
  - `src.infrastructure.adapters.image-store.filesystemImageStore.removeQuarantined` (L245-L245) - Method
  - `src.infrastructure.adapters.image-store.createS3ImageStore.quarantine` (L459-L459) - Method
  - `src.infrastructure.adapters.image-store.createS3ImageStore.removeQuarantined` (L461-L461) - Method
  - `src.infrastructure.adapters.image-store.imageStore.quarantine` (L600-L600) - Method
  - `src.infrastructure.adapters.image-store.imageStore.removeQuarantined` (L602-L602) - Method
- `src/infrastructure/adapters/image.worker.ts`
  - `src.infrastructure.adapters.image.worker.settleWriteback` (L216-L248) - Class
  - `src.infrastructure.adapters.image.worker.settleWriteback.then() callback` (L223-L248) - Function
  - `src.infrastructure.adapters.image.worker.settleWriteback.then() callback.then() callback` (L244-L244) - Function
  - `src.infrastructure.adapters.image.worker.settleWriteback.then() callback.clearQuarantine.then() callback` (L247-L247) - Function
  - `src.infrastructure.adapters.image.worker.handleImageDigestJob` (L261-L316) - Class
  - `src.infrastructure.adapters.image.worker.handleImageDigestJob.then() callback` (L282-L283) - Function
  - `src.infrastructure.adapters.image.worker.handleImageDigestJob.then() callback.then() callback` (L283-L283) - Function
  - `src.infrastructure.adapters.image.worker.handleImageDigestJob.catch() callback` (L285-L315) - Function
  - `src.infrastructure.adapters.image.worker.handleImageDigestJob.catch() callback.then() callback` (L304-L304) - Function
  - `src.infrastructure.adapters.image.worker.enqueueImageDigest` (L334-L363) - Class
  - `src.infrastructure.adapters.image.worker.enqueueImageDigest.runInline` (L338-L347) - Class
  - `src.infrastructure.adapters.image.worker.enqueueImageDigest.runInline.then() callback` (L339-L346) - Function
  - `src.infrastructure.adapters.image.worker.enqueueImageDigest.runInline.then() callback.then() callback` (L346-L346) - Function
  - `src.infrastructure.adapters.image.worker.enqueueImageDigest.then() callback` (L357-L362) - Function
- `src/infrastructure/adapters/media-bucket.ts`
  - `src.infrastructure.adapters.media-bucket.syncFixtureImages.present` (L96-L102) - Class
  - `src.infrastructure.adapters.media-bucket.syncFixtureImages.present.then() callback` (L98-L101) - Function
- `src/infrastructure/adapters/remote-image.ts`
  - `src.infrastructure.adapters.remote-image.digestBytes` (L54-L71) - Class
  - `src.infrastructure.adapters.remote-image.digestBytes.then() callback` (L60-L64) - Function
  - `src.infrastructure.adapters.remote-image.digestBytes.then() callback.finally() callback` (L62-L63) - Function
  - `src.infrastructure.adapters.remote-image.digestBytes.catch() callback` (L66-L69) - Function
  - `src.infrastructure.adapters.remote-image.digestBytes.catch() callback.then() callback` (L67-L69) - Function
- `src/infrastructure/config/fields.ts`
  - `src.infrastructure.config.fields.locale` (L454-L465) - Function
- `src/infrastructure/http/middlewares/cache.ts`
  - `src.infrastructure.http.middlewares.cache.invalidateCache` (L749-L766) - Class
  - `src.infrastructure.http.middlewares.cache.invalidateCache.<function>` (L750-L766) - Function
  - `src.infrastructure.http.middlewares.cache.invalidateCache.<function>.response.on('finish') callback` (L757-L763) - Function
- `src/infrastructure/http/middlewares/upload.ts`
  - `src.infrastructure.http.middlewares.upload.validateUploadedImages` (L293-L340) - Class
  - `src.infrastructure.http.middlewares.upload.validateUploadedImages.paths.map() callback` (L309-L309) - Function
  - `src.infrastructure.http.middlewares.upload.validateUploadedImages.then() callback` (L310-L338) - Function
  - `src.infrastructure.http.middlewares.upload.validateUploadedImages.then() callback.then() callback` (L335-L337) - Function
  - `src.infrastructure.http.middlewares.upload.validateUploadedImages.catch() callback` (L339-L339) - Function
  - `src.infrastructure.http.middlewares.upload.cleanupAfterPartialQuarantine` (L352-L361) - Class
  - `src.infrastructure.http.middlewares.upload.cleanupAfterPartialQuarantine.staged.map() callback` (L357-L357) - Function
  - `src.infrastructure.http.middlewares.upload.cleanupAfterPartialQuarantine.results.filter() callback` (L359-L359) - Function
  - `src.infrastructure.http.middlewares.upload.cleanupAfterPartialQuarantine.map() callback` (L360-L360) - Function
  - `src.infrastructure.http.middlewares.upload.digestQuarantinedKeysInline` (L396-L428) - Class
  - `src.infrastructure.http.middlewares.upload.digestQuarantinedKeysInline.keys.map() callback` (L410-L410) - Function
  - `src.infrastructure.http.middlewares.upload.digestQuarantinedKeysInline.then() callback` (L412-L423) - Function
  - `src.infrastructure.http.middlewares.upload.digestQuarantinedKeysInline.then() callback.digested.map() callback` (L414-L414) - Function
  - `src.infrastructure.http.middlewares.upload.digestQuarantinedKeysInline.then() callback.keys.map() callback` (L420-L420) - Function
  - `src.infrastructure.http.middlewares.upload.digestQuarantinedKeysInline.then() callback.then() callback` (L420-L421) - Function
  - `src.infrastructure.http.middlewares.upload.digestQuarantinedKeysInline.catch() callback` (L424-L427) - Function
  - `src.infrastructure.http.middlewares.upload.digestQuarantinedKeysInline.catch() callback.keys.map() callback` (L425-L425) - Function
  - `src.infrastructure.http.middlewares.upload.digestQuarantinedKeysInline.catch() callback.then() callback` (L425-L426) - Function
  - `src.infrastructure.http.middlewares.upload.quarantineUploadedImages` (L442-L517) - Class
  - `src.infrastructure.http.middlewares.upload.quarantineUploadedImages.staged.map() callback` (L454-L454) - Function
  - `src.infrastructure.http.middlewares.upload.quarantineUploadedImages.then() callback` (L456-L509) - Function
  - `src.infrastructure.http.middlewares.upload.quarantineUploadedImages.then() callback.then() callback` (L459-L460) - Function
  - `src.infrastructure.http.middlewares.upload.quarantineUploadedImages.catch() callback` (L516-L516) - Function
- `src/infrastructure/http/uploads.ts`
  - `src.infrastructure.http.uploads.getFormFiles` (L24-L26) - Function
- `src/infrastructure/i18n/overrides.ts`
  - `src.infrastructure.i18n.overrides.LocaleOverlay` (L19-L31) - Interface
- `src/modules/locales/model.ts`
  - `src.modules.locales.model.derivesBaseLanguage` (L172-L174) - Function
- `src/modules/locales/routes.ts`
  - `src.modules.locales.routes.clearLanguage` (L74-L77) - Class
  - `src.modules.locales.routes.clearLanguage.invalidateCache() callback` (L74-L77) - Function
  - `src.modules.locales.routes.clearCreatedLanguage` (L83-L87) - Class
  - `src.modules.locales.routes.clearCreatedLanguage.invalidateCache() callback` (L83-L87) - Function
- `src/modules/locales/services/actions.ts`
  - `src.modules.locales.services.actions.LanguageStanding` (L19-L24) - Interface

### Image & Media Storage Adapter
The durable byte-level seam between an upload and wherever its bytes actually live. The ImageStore port is the single interface every caller outside the adapter talks to: quarantine moves a staged upload into a non-public location, promote publishes a digested original under a content-derived name, putDerivative publishes a thumbnail under the same stem, and reapUnreferenced sweeps orphaned files. Two implementations ship — filesystemImageStore (local) and createS3ImageStore (S3-compatible bucket) — selected by NODE_MEDIA_DRIVER, so imageUrl stays an opaque handle. The filesystem.ts adapter provides the atomic-write and pruning primitives that both backends share. The image-signatures.ts module identifies an image's format from its magic bytes. The image.worker.ts orchestrates the quarantine → digest → promote → thumbnail pipeline as a background job.

**Related Classes/Methods**:

- `src.infrastructure.adapters.image-store.ImageStore`:51-141
- `src.infrastructure.adapters.image-store.createS3ImageStore`:347-502
- `src.infrastructure.adapters.filesystem.writeFileAtomically`:108-124
- `src.infrastructure.adapters.image-signatures.identifyImage`:94-99

**Source Files:**

- `src/infrastructure/adapters/filesystem.ts`
  - `src.infrastructure.adapters.filesystem.unlinkIfPresent` (L80-L97) - Class
  - `src.infrastructure.adapters.filesystem.unlinkIfPresent.then() callback` (L87-L96) - Function
  - `src.infrastructure.adapters.filesystem.writeFileAtomically` (L108-L124) - Class
  - `src.infrastructure.adapters.filesystem.writeFileAtomically.then() callback` (L116-L116) - Function
  - `src.infrastructure.adapters.filesystem.writeFileAtomically.catch() callback` (L117-L122) - Function
  - `src.infrastructure.adapters.filesystem.writeFileAtomically.catch() callback.then() callback` (L120-L122) - Function
  - `src.infrastructure.adapters.filesystem.pruneUnreferenced` (L206-L250) - Class
  - `src.infrastructure.adapters.filesystem.pruneUnreferenced.catch() callback` (L212-L215) - Function
  - `src.infrastructure.adapters.filesystem.pruneUnreferenced.then() callback` (L216-L250) - Function
  - `src.infrastructure.adapters.filesystem.pruneUnreferenced.then() callback.then() callback` (L246-L249) - Function
- `src/infrastructure/adapters/image-signatures.ts`
  - `src.infrastructure.adapters.image-signatures.hasMarker` (L84-L86) - Class
  - `src.infrastructure.adapters.image-signatures.hasMarker.marker.bytes.every() callback` (L86-L86) - Function
  - `src.infrastructure.adapters.image-signatures.identifyImage` (L94-L99) - Class
  - `src.infrastructure.adapters.image-signatures.identifyImage.SUPPORTED_IMAGE_FORMATS.find() callback` (L96-L98) - Function
  - `src.infrastructure.adapters.image-signatures.identifyImage.SUPPORTED_IMAGE_FORMATS.find() callback.every() callback` (L98-L98) - Function
  - `src.infrastructure.adapters.image-signatures.extensionForImage` (L142-L143) - Class
  - `src.infrastructure.adapters.image-signatures.extensionForImage.SUPPORTED_IMAGE_FORMATS.find() callback` (L143-L143) - Function
- `src/infrastructure/adapters/image-store.ts`
  - `src.infrastructure.adapters.image-store.ImageStore` (L51-L141) - Interface
  - `src.infrastructure.adapters.image-store.ImageStore.promote` (L102-L102) - Method
  - `src.infrastructure.adapters.image-store.ImageStore.putDerivative` (L116-L116) - Method
  - `src.infrastructure.adapters.image-store.ImageStore.reapUnreferenced` (L140-L140) - Method
  - `src.infrastructure.adapters.image-store.writeAtomically` (L223-L224) - Class
  - `src.infrastructure.adapters.image-store.writeAtomically.writeFileAtomically() callback` (L224-L224) - Function
  - `src.infrastructure.adapters.image-store.filesystemImageStore` (L230-L305) - Class
  - `src.infrastructure.adapters.image-store.filesystemImageStore.readQuarantined` (L243-L243) - Method
  - `src.infrastructure.adapters.image-store.filesystemImageStore.promote` (L247-L259) - Method
  - `src.infrastructure.adapters.image-store.filesystemImageStore.putDerivative` (L261-L268) - Method
  - `src.infrastructure.adapters.image-store.filesystemImageStore.remove.then() callback` (L294-L294) - Function
  - `src.infrastructure.adapters.image-store.filesystemImageStore.reapUnreferenced` (L298-L304) - Method
  - `src.infrastructure.adapters.image-store.filesystemImageStore.reapUnreferenced.then() callback` (L303-L303) - Function
  - `src.infrastructure.adapters.image-store.createS3ImageStore` (L347-L502) - Class
  - `src.infrastructure.adapters.image-store.createS3ImageStore.put` (L358-L369) - Class
  - `src.infrastructure.adapters.image-store.createS3ImageStore.put.then() callback` (L369-L369) - Function
  - `src.infrastructure.adapters.image-store.createS3ImageStore.sweep` (L394-L456) - Class
  - `src.infrastructure.adapters.image-store.createS3ImageStore.sweep.then() callback` (L411-L456) - Function
  - `src.infrastructure.adapters.image-store.createS3ImageStore.readQuarantined` (L460-L460) - Method
  - `src.infrastructure.adapters.image-store.createS3ImageStore.promote` (L463-L468) - Method
  - `src.infrastructure.adapters.image-store.createS3ImageStore.promote.then() callback` (L466-L466) - Function
  - `src.infrastructure.adapters.image-store.createS3ImageStore.putDerivative` (L470-L475) - Method
  - `src.infrastructure.adapters.image-store.createS3ImageStore.putDerivative.then() callback` (L473-L473) - Function
  - `src.infrastructure.adapters.image-store.createS3ImageStore.remove.then() callback` (L489-L489) - Function
  - `src.infrastructure.adapters.image-store.createS3ImageStore.remove.catch() callback` (L490-L493) - Function
  - `src.infrastructure.adapters.image-store.createS3ImageStore.reapUnreferenced` (L496-L500) - Method
  - `src.infrastructure.adapters.image-store.createS3ImageStore.reapUnreferenced.then() callback` (L500-L500) - Function
  - `src.infrastructure.adapters.image-store.imageStore` (L599-L607) - Class
  - `src.infrastructure.adapters.image-store.imageStore.readQuarantined` (L601-L601) - Method
  - `src.infrastructure.adapters.image-store.imageStore.promote` (L603-L603) - Method
  - `src.infrastructure.adapters.image-store.imageStore.putDerivative` (L604-L604) - Method
  - `src.infrastructure.adapters.image-store.imageStore.reapUnreferenced` (L606-L606) - Method
- `src/infrastructure/adapters/image.worker.ts`
  - `src.infrastructure.adapters.image.worker.UnsupportedImageFormatError` (L47-L50) - Class
  - `src.infrastructure.adapters.image.worker.QuarantineGoneError` (L58-L61) - Class
  - `src.infrastructure.adapters.image.worker.digestQuarantinedImage` (L149-L194) - Class
  - `src.infrastructure.adapters.image.worker.digestQuarantinedImage.catch() callback` (L152-L159) - Function
  - `src.infrastructure.adapters.image.worker.digestQuarantinedImage.then() callback` (L160-L194) - Function
  - `src.infrastructure.adapters.image.worker.digestQuarantinedImage.then() callback.then() callback.then() callback` (L173-L173) - Function
  - `src.infrastructure.adapters.image.worker.digestQuarantinedImage.then() callback.catch() callback` (L175-L185) - Function
  - `src.infrastructure.adapters.image.worker.digestQuarantinedImage.then() callback.then() callback` (L193-L193) - Function
- `src/infrastructure/adapters/media-bucket.ts`
  - `src.infrastructure.adapters.media-bucket.FixtureSyncResult` (L36-L41) - Interface
  - `src.infrastructure.adapters.media-bucket.fixtureFiles` (L48-L74) - Class
  - `src.infrastructure.adapters.media-bucket.fixtureFiles.FIXTURE_FOLDERS.map() callback` (L50-L72) - Function
  - `src.infrastructure.adapters.media-bucket.FIXTURE_FOLDERS.map() callback.then() callback` (L55-L65) - Function
  - `src.infrastructure.adapters.media-bucket.fixtureFiles.FIXTURE_FOLDERS.map() callback.then() callback.entries.filter() callback` (L58-L58) - Function
  - `src.infrastructure.adapters.media-bucket.fixtureFiles.FIXTURE_FOLDERS.map() callback.then() callback.map() callback` (L60-L65) - Function
  - `src.infrastructure.adapters.media-bucket.fixtureFiles.FIXTURE_FOLDERS.map() callback.then() callback` (L66-L71) - Function
  - `src.infrastructure.adapters.media-bucket.fixtureFiles.then() callback` (L74-L74) - Function
  - `src.infrastructure.adapters.media-bucket.present.then() callback` (L97-L97) - Function
- `src/infrastructure/i18n/served.ts`
  - `src.infrastructure.i18n.served.listServedLocales.fromFiles` (L56-L56) - Class
  - `src.infrastructure.i18n.served.listServedLocales.fromFiles.filter() callback` (L56-L56) - Function

### Kernel Registry Resolution & Cross-Cutting Infrastructure
Supplies the module-descriptor resolution functions and the cross-cutting HTTP infrastructure that every module's request path depends on. The kernel registry exposes pure resolution functions — resolveFigures, resolveLanguageNeutralReads, resolveTranslatables, resolvePersonalDataSections, resolveJobs, resolveRateLimitBudgets — that flatten per-module declarations into a single lookup, keeping the kernel free of any src/modules/* import. The TranslationPort and applyTranslations provide the i18n seam. The HTTP ID validation layer provides isIdString, collectIdPaths, malformedIdIssues, carriedAt, and storedAt. Cross-cutting HTTP concerns — cookie handling, response cache headers, metrics emission, and upload encoding — are defined here so that no module re-implements them. The generate-spec.ts step reads the resolved descriptors to produce the OpenAPI spec.

**Related Classes/Methods**:

- `src.kernel.registry.resolveFigures`:824-834
- `src.kernel.registry.resolveLanguageNeutralReads`:787-795
- `src.kernel.translation.TranslationPort`:66-175
- `src.infrastructure.http.ids.collectIdPaths`:167-184
- `src.infrastructure.i18n.catalog.loadLocaleResources`:224-230

**Source Files:**

- `src/infrastructure/config/shared-rules/cookies.ts`
  - `src.infrastructure.config.shared-rules.cookies.cookies.refine() callback` (L50-L50) - Function
  - `src.infrastructure.config.shared-rules.cookies.cookiesSchema.cookies.refine() callback.every() callback` (L54-L54) - Function
  - `src.infrastructure.config.shared-rules.cookies.cookiesSchema.cookies.refine() callback` (L60-L63) - Function
  - `src.infrastructure.config.shared-rules.cookies.cookiesSchema.cookies.refine() callback.names` (L61-L61) - Class
  - `src.infrastructure.config.shared-rules.cookies.cookiesSchema.cookies.refine() callback.names.map() callback` (L61-L61) - Function
- `src/infrastructure/config/shared-rules/generate-spec.ts`
  - `src.infrastructure.config.shared-rules.generate-spec.GeneratedExport` (L22-L31) - Interface
  - `src.infrastructure.config.shared-rules.generate-spec.GenerateSpec` (L34-L39) - Interface
  - `src.infrastructure.config.shared-rules.generate-spec.KeyedEntry` (L42-L47) - Interface
  - `src.infrastructure.config.shared-rules.generate-spec.keyedListSchema` (L55-L62) - Class
  - `src.infrastructure.config.shared-rules.generate-spec.keyedListSchema.refine() callback` (L59-L59) - Function
  - `src.infrastructure.config.shared-rules.generate-spec.keyedListSchema.refine() callback.entries.map() callback` (L59-L59) - Function
- `src/infrastructure/config/shared-rules/images.ts`
  - `src.infrastructure.config.shared-rules.images.imagesSchema.images.refine() callback` (L51-L54) - Function
  - `src.infrastructure.config.shared-rules.images.imagesSchema.images.refine() callback.mimes` (L52-L52) - Class
  - `src.infrastructure.config.shared-rules.images.imagesSchema.images.refine() callback.mimes.formats.flatMap() callback` (L52-L52) - Function
- `src/infrastructure/config/shared-rules/metrics.ts`
  - `src.infrastructure.config.shared-rules.metrics.metricDataSchema` (L13-L48) - Class
  - `src.infrastructure.config.shared-rules.metrics.refine() callback` (L29-L29) - Function
  - `src.infrastructure.config.shared-rules.metrics.metricDataSchema.refine() callback` (L40-L43) - Function
  - `src.infrastructure.config.shared-rules.metrics.metricsSchema` (L54-L61) - Class
  - `src.infrastructure.config.shared-rules.metrics.metricsSchema.refine() callback` (L55-L58) - Function
  - `src.infrastructure.config.shared-rules.metrics.metricsSchema.refine() callback.names` (L56-L56) - Class
  - `src.infrastructure.config.shared-rules.metrics.metricsSchema.refine() callback.names.map() callback` (L56-L56) - Function
- `src/infrastructure/http/ids.ts`
  - `src.infrastructure.http.ids.isIdString` (L154-L159) - Class
  - `src.infrastructure.http.ids.isIdString.some() callback` (L156-L158) - Function
  - `src.infrastructure.http.ids.collectIdPaths` (L167-L184) - Class
  - `src.infrastructure.http.ids.collectIdPaths.flatMap() callback` (L182-L182) - Function
  - `src.infrastructure.http.ids.carriedAt` (L216-L229) - Class
  - `src.infrastructure.http.ids.carriedAt.value.flatMap() callback` (L222-L223) - Function
  - `src.infrastructure.http.ids.storedAt` (L239-L248) - Class
  - `src.infrastructure.http.ids.storedAt.value.map() callback` (L244-L244) - Function
  - `src.infrastructure.http.ids.malformedIdIssues` (L276-L287) - Class
  - `src.infrastructure.http.ids.malformedIdIssues.flatMap() callback` (L282-L282) - Function
  - `src.infrastructure.http.ids.malformedIdIssues.filter() callback` (L284-L285) - Function
  - `src.infrastructure.http.ids.malformedIdIssues.map() callback` (L287-L287) - Function
- `src/infrastructure/http/middlewares/cache.ts`
  - `src.infrastructure.http.middlewares.cache.CacheOptions` (L202-L287) - Interface
  - `src.infrastructure.http.middlewares.cache.environmentCache` (L732-L736) - Class
  - `src.infrastructure.http.middlewares.cache.environmentCache.scopeKey` (L735-L735) - Method
- `src/infrastructure/http/middlewares/locale.ts`
  - `src.infrastructure.http.middlewares.locale.setLanguageNeutralReads` (L68-L72) - Class
  - `src.infrastructure.http.middlewares.locale.setLanguageNeutralReads.map() callback` (L70-L70) - Function
  - `src.infrastructure.http.middlewares.locale.isLanguageNeutral` (L83-L87) - Class
  - `src.infrastructure.http.middlewares.locale.isLanguageNeutral.languageNeutralPatterns.some() callback` (L86-L86) - Function
- `src/infrastructure/http/middlewares/upload.ts`
  - `src.infrastructure.http.middlewares.upload.resolveUploadDestination` (L72-L94) - Class
  - `src.infrastructure.http.middlewares.upload.resolveUploadDestination.then() callback` (L92-L92) - Function
  - `src.infrastructure.http.middlewares.upload.resolveUploadDestination.catch() callback` (L93-L93) - Function
  - `src.infrastructure.http.middlewares.upload.withLocaleRestored` (L222-L229) - Class
  - `src.infrastructure.http.middlewares.upload.withLocaleRestored.<function>` (L224-L229) - Function
  - `src.infrastructure.http.middlewares.upload.withLocaleRestored.<function>.middleware() callback` (L225-L229) - Function
  - `src.infrastructure.http.middlewares.upload.upload` (L540-L542) - Class
  - `src.infrastructure.http.middlewares.upload.upload.image` (L541-L541) - Method
- `src/infrastructure/i18n/catalog.ts`
  - `src.infrastructure.i18n.catalog.loadLocaleResources` (L224-L230) - Class
  - `src.infrastructure.i18n.catalog.loadLocaleResources.map() callback` (L226-L229) - Function
- `src/kernel/registry.ts`
  - `src.kernel.registry.resolveTranslatables` (L690-L700) - Class
  - `src.kernel.registry.resolveTranslatables.appModules.flatMap() callback` (L698-L698) - Function
  - `src.kernel.registry.resolveLanguageNeutralReads` (L787-L795) - Class
  - `src.kernel.registry.resolveLanguageNeutralReads.appModules.flatMap() callback` (L790-L791) - Function
  - `src.kernel.registry.resolveLanguageNeutralReads.appModules.flatMap() callback.map() callback` (L791-L791) - Function
  - `src.kernel.registry.resolveFigures` (L824-L834) - Class
  - `src.kernel.registry.resolveFigures.appModules.flatMap() callback` (L828-L831) - Function
  - `src.kernel.registry.resolveFigures.appModules.flatMap() callback.map() callback` (L830-L830) - Function
- `src/kernel/translation.ts`
  - `src.kernel.translation.TranslationPort` (L66-L175) - Interface
  - `src.kernel.translation.applyTranslations.resolved` (L368-L373) - Class
  - `src.kernel.translation.applyTranslations.resolved.items.map() callback` (L370-L370) - Function
- `src/modules/locales/module.ts`
  - `src.modules.locales.module.onRegistered` (L40-L80) - Class
  - `src.modules.locales.module.onRegistered.registerLocaleOverrideProvider() callback` (L47-L47) - Function
  - `src.modules.locales.module.onRegistered.readAll` (L64-L67) - Method
  - `src.modules.locales.module.onRegistered.readAll.then() callback` (L67-L67) - Function
  - `src.modules.locales.module.onRegistered.readAll.then() callback.rows.map() callback` (L67-L67) - Function
  - `src.modules.locales.module.onRegistered.canPreviewDrafts` (L69-L69) - Method
  - `src.modules.locales.module.onRegistered.readServed` (L70-L73) - Method
  - `src.modules.locales.module.onRegistered.readServed.then() callback` (L73-L73) - Function
  - `src.modules.locales.module.onRegistered.readServed.then() callback.rows.map() callback` (L73-L73) - Function
- `src/modules/locales/routes.ts`
  - `src.modules.locales.routes.messagesCache` (L93-L99) - Class
  - `src.modules.locales.routes.messagesCache.scopeKey` (L98-L98) - Method
  - `src.modules.locales.routes.publicLocaleCache` (L113-L121) - Class
  - `src.modules.locales.routes.publicLocaleCache.scopeKey` (L119-L120) - Method
