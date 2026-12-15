---
tags:
  - 2brain
  - 2brain/arch
  - project/target-repo
type: architecture
component: Media_i18n_Artifact_Synchronization
---

```mermaid
graph LR
    Media_Bucket_Reconciliation_Upload_Pipeline["Media Bucket Reconciliation & Upload Pipeline"]
    i18n_Catalog_Discovery_Translation_Kernel["i18n Catalog Discovery & Translation Kernel"]
    Locale_Module_Domain_Services["Locale Module Domain Services"]
    i18n_Catalog_Discovery_Translation_Kernel -- "Dispatches all translation read/write/search operations to the registered port at runtime" --> Locale_Module_Domain_Services
    Locale_Module_Domain_Services -- "Registers TranslationPort implementation at boot (inversion of control)" --> i18n_Catalog_Discovery_Translation_Kernel
```

## Details

Handles the build-time synchronization of non-code artifacts: media assets (product images, user avatars, uploaded files) and internationalization catalogs. sync-media.main is the script that reconciles the database's media records with the S3-compatible bucket (Garage), ensuring the bucket's contents match what the application expects. serveBucketAsWebsite configures the bucket adapter to serve images as a static website. The upload pipeline (RequestImage, readUploadedImage, deleteUpload) defines the request/response shapes for image handling that the generated API client must mirror. The i18n catalog layer (dictionaryFilesIn, applyTranslations, Translatable) manages the discovery and application of locale dictionary files that the build step bundles into the deployment. resolveStaffReadPurposes from the kernel registry feeds the staff-facing read paths that the media sync must respect. This sub-component is distinct from the code-generation pipeline because its artifacts are binary (images) or locale-specific (translation files) rather than TypeScript, and its synchronization is a reconciliation (compare-and-copy) rather than a regeneration (derive-from-source).

### Media Bucket Reconciliation & Upload Pipeline
Owns the full lifecycle of binary media artifacts: the build-time reconciliation script that ensures the S3-compatible bucket contains every committed fixture image and is configured as a static website endpoint, the runtime upload pipeline defining request/response shapes for image handling, and the S3 image-store adapter that abstracts object storage operations. The reconciliation is idempotent (HEAD-then-PUT, skip-existing) and runs as a deploy-time setup step before the application starts.

**Related Classes/Methods**:

- `scripts.db.sync-media.main`:25-39
- `src.infrastructure.adapters.media-bucket.serveBucketAsWebsite`:130-142
- `src.infrastructure.http.uploads.RequestImage`:29-58
- `src.infrastructure.http.uploads.readUploadedImage`:68-117

**Source Files:**

- `scripts/db/sync-media.ts`
  - `scripts.db.sync-media.main` (L25-L39) - Class
  - `scripts.db.sync-media.then() callback` (L33-L33) - Function
  - `scripts.db.sync-media.main.then() callback` (L34-L38) - Function
  - `scripts.db.sync-media.runScript() callback` (L44-L44) - Function
- `src/infrastructure/adapters/image-store.ts`
  - `src.infrastructure.adapters.image-store.ImageStore.remove` (L128-L128) - Method
  - `src.infrastructure.adapters.image-store.filesystemImageStore.remove` (L270-L296) - Method
  - `src.infrastructure.adapters.image-store.createS3ImageStore.deleteIfPresent` (L376-L386) - Class
  - `src.infrastructure.adapters.image-store.createS3ImageStore.deleteIfPresent.then() callback` (L386-L386) - Function
  - `src.infrastructure.adapters.image-store.createS3ImageStore.remove` (L477-L494) - Method
  - `src.infrastructure.adapters.image-store.imageStore.remove` (L605-L605) - Method
- `src/infrastructure/adapters/image.worker.ts`
  - `src.infrastructure.adapters.image.worker.enqueueIfImagePending` (L383-L407) - Class
  - `src.infrastructure.adapters.image.worker.enqueueIfImagePending.then() callback` (L399-L406) - Function
- `src/infrastructure/adapters/media-bucket.ts`
  - `src.infrastructure.adapters.media-bucket.serveBucketAsWebsite` (L130-L142) - Class
  - `src.infrastructure.adapters.media-bucket.serveBucketAsWebsite.then() callback` (L142-L142) - Function
- `src/infrastructure/http/middlewares/upload.ts`
  - `src.infrastructure.http.middlewares.upload.releaseUnclaimedUpload` (L373-L383) - Class
  - `src.infrastructure.http.middlewares.upload.releaseUnclaimedUpload.response.once('close') callback` (L374-L382) - Function
- `src/infrastructure/http/uploads.ts`
  - `src.infrastructure.http.uploads.RequestImage` (L29-L58) - Interface
  - `src.infrastructure.http.uploads.readUploadedImage` (L68-L117) - Class
  - `src.infrastructure.http.uploads.deleteUpload` (L88-L88) - Method
  - `src.infrastructure.http.uploads.readUploadedImage.deleteUpload` (L115-L115) - Method
- `src/infrastructure/runtime/after-commit.ts`
  - `src.infrastructure.runtime.after-commit.afterCommit` (L20-L31) - Class
  - `src.infrastructure.runtime.after-commit.afterCommit.catch() callback` (L28-L31) - Function
- `src/modules/account/services/oauth.ts`
  - `src.modules.account.services.oauth.discardAvatar` (L256-L259) - Class
  - `src.modules.account.services.oauth.discardAvatar.then() callback` (L257-L259) - Function
- `src/modules/notes/services/cover.ts`
  - `src.modules.notes.services.cover.applyCover` (L45-L82) - Class
  - `src.modules.notes.services.cover.applyCover.then() callback.afterCommit('image enqueue') callback` (L62-L67) - Function
  - `src.modules.notes.services.cover.applyCover.then() callback.then() callback` (L72-L72) - Function
  - `src.modules.notes.services.cover.applyCover.then() callback` (L73-L81) - Function
- `src/modules/notes/services/crud.ts`
  - `src.modules.notes.services.crud.deleteLoaded` (L273-L293) - Class
  - `src.modules.notes.services.crud.deleteLoaded.withTransaction() callback` (L277-L283) - Function
  - `src.modules.notes.services.crud.deleteLoaded.withTransaction() callback.then() callback` (L282-L282) - Function
  - `src.modules.notes.services.crud.deleteLoaded.then() callback` (L285-L293) - Function
- `src/modules/notes/services/personal-data.ts`
  - `src.modules.notes.services.personal-data.eraseForUser` (L95-L106) - Class
  - `src.modules.notes.services.personal-data.eraseForUser.then() callback.then() callback` (L99-L99) - Function
  - `src.modules.notes.services.personal-data.eraseForUser.then() callback` (L102-L105) - Function
  - `src.modules.notes.services.personal-data.eraseForUser.then() callback.<function>` (L102-L105) - Function
  - `src.modules.notes.services.personal-data.eraseForUser.then() callback.<function>.imageUrls.map() callback` (L103-L103) - Function
  - `src.modules.notes.services.personal-data.eraseForUser.then() callback.<function>.then() callback` (L104-L104) - Function
- `src/modules/products/services/crud.ts`
  - `src.modules.products.services.crud.enqueuePendingImage` (L118-L124) - Class
  - `src.modules.products.services.crud.enqueuePendingImage.afterCommit('image enqueue') callback` (L121-L121) - Function
  - `src.modules.products.services.crud.finishCreate` (L186-L212) - Class
  - `src.modules.products.services.crud.finishCreate.afterCommit('re-read') callback` (L195-L195) - Function
  - `src.modules.products.services.crud.finishCreate.afterCommit('re-read') callback.then() callback` (L195-L195) - Function
  - `src.modules.products.services.crud.finishCreate.then() callback` (L198-L210) - Function
  - `src.modules.products.services.crud.finishCreate.then() callback.afterCommit('audit') callback` (L201-L207) - Function
  - `src.modules.products.services.crud.finishCreate.then() callback.then() callback` (L210-L210) - Function
  - `src.modules.products.services.crud.finishUpdate` (L454-L462) - Class
  - `src.modules.products.services.crud.finishUpdate.then() callback` (L459-L460) - Function
  - `src.modules.products.services.crud.finishUpdateById` (L502-L532) - Class
  - `src.modules.products.services.crud.finishUpdateById.afterCommit('audit') callback` (L509-L527) - Function
  - `src.modules.products.services.crud.finishUpdateById.then() callback` (L532-L532) - Function
- `src/modules/products/services/lookups.ts`
  - `src.modules.products.services.lookups.titlesOf` (L145-L155) - Class
  - `src.modules.products.services.lookups.titlesOf.then() callback` (L146-L155) - Function
  - `src.modules.products.services.lookups.titlesById` (L163-L164) - Class
  - `src.modules.products.services.lookups.titlesById.then() callback` (L164-L164) - Function
- `src/modules/products/services/remove.ts`
  - `src.modules.products.services.remove.announceDeleted` (L35-L48) - Class
  - `src.modules.products.services.remove.announceDeleted.then() callback` (L41-L46) - Function
  - `src.modules.products.services.remove.announceDeleted.then() callback.announceInTransaction() callback` (L42-L46) - Function
  - `src.modules.products.services.remove.remove` (L63-L107) - Class
  - `src.modules.products.services.remove.remove.announceDeleted() callback.then() callback` (L91-L91) - Function
  - `src.modules.products.services.remove.remove.announceDeleted() callback` (L101-L102) - Function
  - `src.modules.products.services.remove.remove.then() callback` (L103-L106) - Function
- `src/modules/users/services/credentials.ts`
  - `src.modules.users.services.credentials.setPassword.isEdit` (L57-L57) - Class
  - `src.modules.users.services.credentials.setPassword.isEdit.some() callback` (L57-L57) - Function
  - `src.modules.users.services.credentials.mirrorSpentCode.entry` (L363-L363) - Class
  - `src.modules.users.services.credentials.mirrorSpentCode.entry.user.twoFactorMethods.find() callback` (L363-L363) - Function
- `src/modules/users/services/image.ts`
  - `src.modules.users.services.image.enqueueIfPending` (L19-L25) - Class
  - `src.modules.users.services.image.enqueueIfPending.afterCommit('image enqueue') callback` (L22-L22) - Function
- `src/modules/users/services/own-account.ts`
  - `src.modules.users.services.own-account.eraseScheduledDeletion` (L155-L160) - Class
  - `src.modules.users.services.own-account.eraseScheduledDeletion.erase() callback` (L160-L160) - Function
- `src/modules/users/services/read.ts`
  - `src.modules.users.services.read.getById` (L33-L36) - Class
  - `src.modules.users.services.read.getById.then() callback` (L35-L35) - Function
  - `src.modules.users.services.read.toUserContract` (L72-L86) - Class
  - `src.modules.users.services.read.toUserContract.then() callback` (L75-L85) - Function
  - `src.modules.users.services.read.toUserListItems` (L97-L120) - Class
  - `src.modules.users.services.read.toUserListItems.ids` (L101-L101) - Class
  - `src.modules.users.services.read.toUserListItems.ids.rows.map() callback` (L101-L101) - Function
  - `src.modules.users.services.read.toUserListItems.then() callback` (L106-L118) - Function
  - `src.modules.users.services.read.toUserListItems.then() callback.rows.map() callback` (L107-L117) - Function
- `src/modules/users/services/reaper.ts`
  - `src.modules.users.services.reaper.customersOnly` (L19-L22) - Class
  - `src.modules.users.services.reaper.customersOnly.accounts.map() callback` (L21-L21) - Function
  - `src.modules.users.services.reaper.customersOnly.then() callback` (L22-L22) - Function
  - `src.modules.users.services.reaper.customersOnly.then() callback.accounts.filter() callback` (L22-L22) - Function
- `src/modules/users/services/remove.ts`
  - `src.modules.users.services.remove.erase` (L98-L125) - Class
  - `src.modules.users.services.remove.erase.withTransaction() callback` (L104-L107) - Function
  - `src.modules.users.services.remove.erase.withTransaction() callback.then() callback` (L105-L106) - Function
  - `src.modules.users.services.remove.erase.then() callback` (L108-L125) - Function
  - `src.modules.users.services.remove.erase.then() callback.then() callback` (L124-L124) - Function
- `src/modules/users/services/update.ts`
  - `src.modules.users.services.update.saveThenClean` (L187-L199) - Class
  - `src.modules.users.services.update.saveThenClean.then() callback` (L192-L199) - Function

### i18n Catalog Discovery & Translation Kernel
Provides the vocabulary and discovery layer for internationalization: the catalog module that discovers locale dictionary files on disk, the kernel translation layer that defines the Translatable interface and applyTranslations for merging per-module dictionaries into the i18next resource bundle, the served-languages module that resolves which locales a deployment actually offers, and the kernel registry's resolveStaffReadPurposes. This is the kernel + infrastructure layer that defines the shared vocabulary without owning any specific translation data.

**Related Classes/Methods**:

- `src.infrastructure.i18n.catalog.dictionaryFilesIn`:35-50
- `src.kernel.translation.applyTranslations`:361-381
- `src.kernel.translation.Translatable`:342-344
- `src.kernel.registry.resolveStaffReadPurposes`:767-778

**Source Files:**

- `src/infrastructure/config/shared-rules/rate-limits.ts`
  - `src.infrastructure.config.shared-rules.rate-limits.camelCaseOf` (L40-L41) - Class
  - `src.infrastructure.config.shared-rules.rate-limits.camelCaseOf.namespace.replaceAll() callback` (L41-L41) - Function
  - `src.infrastructure.config.shared-rules.rate-limits.rateLimitsBlockSchema` (L44-L49) - Class
  - `src.infrastructure.config.shared-rules.rate-limits.rateLimitsBlockSchema.refine() callback` (L45-L46) - Function
  - `src.infrastructure.config.shared-rules.rate-limits.rateLimitsBlockSchema.refine() callback.every() callback` (L46-L46) - Function
- `src/infrastructure/i18n/catalog.ts`
  - `src.infrastructure.i18n.catalog.dictionaryFilesIn` (L35-L50) - Class
  - `src.infrastructure.i18n.catalog.dictionaryFilesIn.filter() callback` (L39-L39) - Function
  - `src.infrastructure.i18n.catalog.localeCandidatesFor` (L79-L84) - Class
  - `src.infrastructure.i18n.catalog.localeCandidatesFor.filter() callback` (L82-L82) - Function
- `src/infrastructure/i18n/served.ts`
  - `src.infrastructure.i18n.served.ServedLanguages` (L18-L23) - Interface
  - `src.infrastructure.i18n.served.draftLocaleFor` (L68-L71) - Class
  - `src.infrastructure.i18n.served.draftLocaleFor.find() callback` (L70-L70) - Function
- `src/infrastructure/persistence/create-repository.ts`
  - `src.infrastructure.persistence.create-repository.buildWhere.ids` (L189-L191) - Class
  - `src.infrastructure.persistence.create-repository.buildWhere.ids.value.filter() callback` (L190-L190) - Function
  - `src.infrastructure.persistence.create-repository.buildWhere.ids.map() callback` (L191-L191) - Function
  - `src.infrastructure.persistence.create-repository.createRepository.buildWhere` (L585-L585) - Method
- `src/infrastructure/persistence/search.ts`
  - `src.infrastructure.persistence.search.addTextFilter` (L156-L166) - Class
  - `src.infrastructure.persistence.search.addTextFilter.fields.map() callback` (L163-L165) - Function
- `src/kernel/access/query.ts`
  - `src.kernel.access.query.coerce` (L65-L72) - Class
  - `src.kernel.access.query.coerce.userId` (L71-L71) - Method
- `src/kernel/registry.ts`
  - `src.kernel.registry.resolveStaffReadPurposes` (L767-L778) - Class
  - `src.kernel.registry.resolveStaffReadPurposes.appModules.flatMap() callback` (L771-L775) - Function
  - `src.kernel.registry.resolveStaffReadPurposes.appModules.flatMap() callback.map() callback` (L774-L774) - Function
- `src/kernel/translation.ts`
  - `src.kernel.translation.Translatable` (L342-L344) - Interface
  - `src.kernel.translation.applyTranslations` (L361-L381) - Class
  - `src.kernel.translation.applyTranslations.items.map() callback` (L377-L380) - Function
- `src/modules/notes/services/crud.ts`
  - `src.modules.notes.services.crud.translatedOne` (L128-L131) - Class
  - `src.modules.notes.services.crud.translatedOne.then() callback` (L130-L130) - Function
  - `src.modules.notes.services.crud.search` (L155-L202) - Class
  - `src.modules.notes.services.crud.search.found` (L170-L193) - Class
  - `src.modules.notes.services.crud.search.found.then() callback.$or._id.$in.ids.map() callback` (L187-L187) - Function
  - `src.modules.notes.services.crud.search.found.then() callback` (L195-L201) - Function
  - `src.modules.notes.services.crud.search.found.then() callback.items.map() callback` (L199-L199) - Function
  - `src.modules.notes.services.crud.search.found.then() callback.then() callback` (L200-L200) - Function
- `src/modules/notes/services/personal-data.ts`
  - `src.modules.notes.services.personal-data.titlesInOtherLanguages.tags` (L36-L38) - Class
  - `src.modules.notes.services.personal-data.titlesInOtherLanguages.tags.filter() callback` (L37-L37) - Function
  - `src.modules.notes.services.personal-data.titlesInOtherLanguages.tags.map() callback` (L39-L39) - Function
- `src/modules/orders/services/place.ts`
  - `src.modules.orders.services.place.placeOrder.orderItems` (L156-L161) - Class
  - `src.modules.orders.services.place.placeOrder.orderItems.input.lines.map() callback` (L160-L160) - Function
- `src/modules/orders/services/snapshot.ts`
  - `src.modules.orders.services.snapshot.resolveSnapshotProducts` (L37-L52) - Class
  - `src.modules.orders.services.snapshot.resolveSnapshotProducts.runWithLocale() callback` (L41-L51) - Function
  - `src.modules.orders.services.snapshot.resolveSnapshotProducts.runWithLocale() callback.products.map() callback` (L44-L44) - Function
  - `src.modules.orders.services.snapshot.resolveSnapshotProducts.runWithLocale() callback.then() callback` (L46-L50) - Function
  - `src.modules.orders.services.snapshot.resolveSnapshotProducts.runWithLocale() callback.then() callback.products.map() callback` (L47-L50) - Function
  - `src.modules.orders.services.snapshot.freezeOrderLines` (L65-L101) - Class
  - `src.modules.orders.services.snapshot.freezeOrderLines.then() callback` (L70-L100) - Function
  - `src.modules.orders.services.snapshot.freezeOrderLines.then() callback.resolvedProducts.map() callback` (L71-L100) - Function
- `src/modules/products/services/read.ts`
  - `src.modules.products.services.read.resolveToLocale` (L36-L37) - Class
  - `src.modules.products.services.read.resolveToLocale.then() callback` (L37-L37) - Function
  - `src.modules.products.services.read.getById` (L51-L61) - Class
  - `src.modules.products.services.read.getById.then() callback` (L60-L60) - Function
  - `src.modules.products.services.read.getByIdForCaller` (L76-L94) - Class
  - `src.modules.products.services.read.getByIdForCaller.then() callback` (L85-L92) - Function
  - `src.modules.products.services.read.presentWithStanding` (L116-L123) - Class
  - `src.modules.products.services.read.presentWithStanding.then() callback` (L123-L123) - Function
  - `src.modules.products.services.read.withTranslations` (L133-L143) - Class
  - `src.modules.products.services.read.withTranslations.then() callback` (L140-L141) - Function
- `src/modules/products/services/search.ts`
  - `src.modules.products.services.search.search` (L36-L62) - Class
  - `src.modules.products.services.search.search.resultPromise.then() callback` (L59-L60) - Function
  - `src.modules.products.services.search.search.resultPromise.then() callback.then() callback` (L60-L60) - Function
  - `src.modules.products.services.search.searchWithTranslatedText` (L71-L97) - Class
  - `src.modules.products.services.search.searchWithTranslatedText.then() callback` (L86-L96) - Function
  - `src.modules.products.services.search.searchWithTranslatedText.then() callback.union.$or._id.$in.translatedIds.map() callback` (L91-L91) - Function
  - `src.modules.products.services.search.searchForCaller` (L107-L118) - Class
  - `src.modules.products.services.search.searchForCaller.then() callback` (L112-L118) - Function
  - `src.modules.products.services.search.searchForCaller.then() callback.items.result.items.map() callback` (L116-L116) - Function
- `src/modules/products/services/translated-write.ts`
  - `src.modules.products.services.translated-write.clearOmittedLocales` (L177-L192) - Class
  - `src.modules.products.services.translated-write.clearOmittedLocales.then() callback` (L181-L192) - Function
  - `src.modules.products.services.translated-write.clearOmittedLocales.then() callback.translations.map() callback` (L184-L187) - Function

### Locale Module Domain Services
The domain module for locales: the bounded context that owns the languages, localeentries, and translations collections and exposes the API for managing translations at runtime. Contains the repository layer (CRUD over the three collections with revision-bump invariant), the apps registry defining which frontend apps exist, and the service layer implementing business logic for locale management. The findServedEntityTranslations and resolveEntityFields queries are the read paths that the i18n kernel consumes to resolve entity-level translations.

**Related Classes/Methods**:

- `src.modules.locales.repository.findServedEntityTranslations`:477-487
- `src.modules.locales.repository.resolveEntityFields`:500-545
- `src.modules.locales.apps.frontendAppIds`:49-52
- `src.modules.locales.repository.servedTags`:460-471
- `src.modules.locales.repository.countEntriesByLocale`:125-135

**Source Files:**

- `src/modules/locales/apps.ts`
  - `src.modules.locales.apps.extraFrontendApps` (L28-L32) - Class
  - `src.modules.locales.apps.extraFrontendApps.NODE_LOCALE_APPS_EXTRA.map() callback` (L29-L32) - Function
  - `src.modules.locales.apps.listApps` (L35-L46) - Class
  - `src.modules.locales.apps.listApps.rows.filter() callback` (L45-L45) - Function
  - `src.modules.locales.apps.frontendAppIds` (L49-L52) - Class
  - `src.modules.locales.apps.frontendAppIds.filter() callback` (L51-L51) - Function
  - `src.modules.locales.apps.frontendAppIds.map() callback` (L52-L52) - Function
  - `src.modules.locales.apps.isKnownApp` (L55-L55) - Class
  - `src.modules.locales.apps.isKnownApp.some() callback` (L55-L55) - Function
- `src/modules/locales/repository.ts`
  - `src.modules.locales.repository.countEntriesByLocale` (L125-L135) - Class
  - `src.modules.locales.repository.countEntriesByLocale.then() callback` (L135-L135) - Function
  - `src.modules.locales.repository.countEntriesByLocale.then() callback.rows.map() callback` (L135-L135) - Function
  - `src.modules.locales.repository.servedTags` (L460-L471) - Class
  - `src.modules.locales.repository.servedTags.then() callback` (L471-L471) - Function
  - `src.modules.locales.repository.servedTags.then() callback.filter() callback` (L471-L471) - Function
  - `src.modules.locales.repository.findServedEntityTranslations` (L477-L487) - Class
  - `src.modules.locales.repository.findServedEntityTranslations.then() callback` (L481-L486) - Function
  - `src.modules.locales.repository.resolveEntityFields` (L500-L545) - Class
  - `src.modules.locales.repository.resolveEntityFields.then() callback.locale.$in.localeCandidates.map() callback` (L514-L514) - Function
  - `src.modules.locales.repository.resolveEntityFields.then() callback.locale.$in.filter() callback` (L515-L515) - Function
  - `src.modules.locales.repository.resolveEntityFields.then() callback` (L522-L545) - Function
  - `src.modules.locales.repository.resolveEntityFields.then() callback.leastSpecificFirst` (L530-L532) - Class
  - `src.modules.locales.repository.resolveEntityFields.then() callback.leastSpecificFirst.localeCandidates.map() callback` (L531-L531) - Function
  - `src.modules.locales.repository.findEntityIdsByFieldMatch` (L558-L583) - Class
  - `src.modules.locales.repository.findEntityIdsByFieldMatch.then() callback.locale.$in.localeCandidates.map() callback` (L572-L572) - Function
  - `src.modules.locales.repository.findEntityIdsByFieldMatch.then() callback.locale.$in.filter() callback` (L573-L573) - Function
  - `src.modules.locales.repository.findEntityIdsByFieldMatch.then() callback.$or.fields.map() callback` (L575-L577) - Function
  - `src.modules.locales.repository.findEntityIdsByFieldMatch.then() callback` (L583-L583) - Function
  - `src.modules.locales.repository.findEntityIdsByFieldMatch.then() callback.rows.map() callback` (L583-L583) - Function
- `src/modules/locales/services/capabilities.ts`
  - `src.modules.locales.services.capabilities.mergeCapabilities` (L139-L165) - Class
  - `src.modules.locales.services.capabilities.mergeCapabilities.toSorted() callback` (L164-L164) - Function
  - `src.modules.locales.services.capabilities.readDynamicTier` (L172-L200) - Class
  - `src.modules.locales.services.capabilities.readDynamicTier.then() callback` (L188-L192) - Function
  - `src.modules.locales.services.capabilities.readDynamicTier.catch() callback` (L193-L200) - Function
  - `src.modules.locales.services.capabilities.listCapabilities` (L230-L251) - Class
  - `src.modules.locales.services.capabilities.listCapabilities.then() callback` (L234-L251) - Function
  - `src.modules.locales.services.capabilities.readLanguage.then() callback.language` (L269-L269) - Class
  - `src.modules.locales.services.capabilities.readLanguage.then() callback.language.locales.find() callback` (L269-L269) - Function
  - `src.modules.locales.services.capabilities.describeStoredLanguage` (L280-L294) - Class
  - `src.modules.locales.services.capabilities.describeStoredLanguage.then() callback` (L284-L294) - Function
- `src/modules/locales/services/messages.ts`
  - `src.modules.locales.services.messages.readMessages` (L34-L52) - Class
  - `src.modules.locales.services.messages.readMessages.then() callback` (L41-L51) - Function
  - `src.modules.locales.services.messages.readMessages.then() callback.then() callback` (L44-L49) - Function
  - `src.modules.locales.services.messages.readApiOverrides` (L64-L92) - Class
  - `src.modules.locales.services.messages.readApiOverrides.then() callback` (L65-L92) - Function
  - `src.modules.locales.services.messages.readLocaleOverlay` (L99-L104) - Class
  - `src.modules.locales.services.messages.readLocaleOverlay.then() callback` (L104-L104) - Function
- `src/modules/locales/services/translatables.ts`
  - `src.modules.locales.services.translatables.translatableCacheTags` (L34-L36) - Class
  - `src.modules.locales.services.translatables.translatableCacheTags.flatMap() callback` (L35-L35) - Function
- `src/modules/locales/services/translations.ts`
  - `src.modules.locales.services.translations.planSlot.planFields.unknownField` (L142-L144) - Class
  - `src.modules.locales.services.translations.planSlot.planFields.unknownField.find() callback` (L143-L143) - Function
  - `src.modules.locales.services.translations.withCanonicalKeys` (L195-L198) - Class
  - `src.modules.locales.services.translations.withCanonicalKeys.map() callback` (L197-L197) - Function
  - `src.modules.locales.services.translations.planForPort` (L310-L324) - Class
  - `src.modules.locales.services.translations.planForPort.then() callback` (L314-L323) - Function
  - `src.modules.locales.services.translations.planForPort.then() callback.planned.plan.planned.map() callback` (L318-L321) - Function
  - `src.modules.locales.services.translations.clearOmittedInPayload` (L439-L450) - Class
  - `src.modules.locales.services.translations.clearOmittedInPayload.map() callback` (L444-L449) - Function
  - `src.modules.locales.services.translations.getEntityTranslations` (L492-L524) - Class
  - `src.modules.locales.services.translations.getEntityTranslations.then() callback` (L503-L523) - Function
  - `src.modules.locales.services.translations.getEntityTranslations.then() callback.translations.map() callback` (L518-L518) - Function
- `src/modules/observability/services/stream.ts`
  - `src.modules.observability.services.stream.<function>.then() callback` (L109-L112) - Function
  - `src.modules.observability.services.stream.streamObservabilityMetrics.updatesInterval` (L159-L161) - Class
  - `src.modules.observability.services.stream.streamObservabilityMetrics.updatesInterval.setInterval() callback` (L159-L161) - Function
  - `src.modules.observability.services.stream.streamObservabilityMetrics.heartbeatInterval` (L167-L169) - Class
  - `src.modules.observability.services.stream.streamObservabilityMetrics.heartbeatInterval.setInterval() callback` (L167-L169) - Function
