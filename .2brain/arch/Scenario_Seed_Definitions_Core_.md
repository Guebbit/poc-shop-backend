---
tags:
  - 2brain
  - 2brain/arch
  - project/target-repo
type: architecture
component: Scenario_Seed_Definitions_Core_
---

```mermaid
graph LR
    Inventory_Stock_Reservation_Domain["Inventory Stock & Reservation Domain"]
    Scenario_Seed_Composition_Module_Fixture_Registry["Scenario Seed Composition & Module Fixture Registry"]
    Cross_Module_Service_Orchestration_Ops_Tooling["Cross-Module Service Orchestration & Ops Tooling"]
    Scenario_Seed_Composition_Module_Fixture_Registry -- "Data-level seeding of product and stock-level rows" --> Inventory_Stock_Reservation_Domain
    Scenario_Seed_Composition_Module_Fixture_Registry -- "HTTP loopback drive exercising end-to-end business flows" --> Cross_Module_Service_Orchestration_Ops_Tooling
    Cross_Module_Service_Orchestration_Ops_Tooling -- "Synchronous stock-level query during checkout and backorder identification" --> Inventory_Stock_Reservation_Domain
```

## Details

The heart of the subsystem — the individual named scenario files and the module-fixture table that composes them. blank.ts seeds only the access model, named accounts, and baseline-marked fixtures. furnished.scenario.ts and shop.scenario.ts layer on the full product catalog, notes, addresses, locales, and a drive() history. Each per-module file exports a seed() function and a moduleFixture entry. module-fixtures.ts collects all entries into the moduleFixtures table, provides asWaveEntries for topological scheduling, baselineModuleFixtures for the blank subset, and historyEdits for the drive() sequence. The compile-time check in check.ts asserts that every key in moduleFixtures is present in enabledModules. 16 leaf clusters, 179 symbols across 29 files.

### Inventory Stock & Reservation Domain
The inventory bounded context's stock-level and reservation engine. It owns the stockLevelRepository (insert-if-absent, apply-delta, find-by-product), the reservation lifecycle (reserve, overdue), availability computation (availability, levels), and the Prometheus metrics that expose reserved/outstanding units per product. This is the domain that scenario fixtures must seed correctly — every seedProductsCollection call in Group 2 ultimately produces rows that this repository reads and mutates. The orderedByProduct and outstandingByProduct queries feed the availability calculation, closing the loop between seeded catalog data and real-time stock visibility.

**Related Classes/Methods**:

- `src.modules.inventory.repository.stockLevelRepository`:228-501
- `src.modules.inventory.repository.orderedByProduct`:170-179
- `src.modules.inventory.metrics._inventoryReservedUnitsTotal`:37-44

**Source Files:**

- `src/modules/inventory/metrics.ts`
  - `src.modules.inventory.metrics._inventoryReservedUnitsTotal` (L37-L44) - Class
  - `src.modules.inventory.metrics._inventoryReservedUnitsTotal.collect` (L41-L43) - Method
- `src/modules/inventory/repository.ts`
  - `src.modules.inventory.repository.orderedByProduct` (L170-L179) - Class
  - `src.modules.inventory.repository.orderedByProduct.then() callback` (L179-L179) - Function
  - `src.modules.inventory.repository.orderedByProduct.then() callback.rows.map() callback` (L179-L179) - Function
  - `src.modules.inventory.repository.outstandingByProduct` (L188-L221) - Class
  - `src.modules.inventory.repository.outstandingByProduct.then() callback` (L211-L221) - Function
  - `src.modules.inventory.repository.stockLevelRepository` (L228-L501) - Class
  - `src.modules.inventory.repository.stockLevelRepository.insertIfAbsent` (L271-L288) - Method
  - `src.modules.inventory.repository.stockLevelRepository.insertIfAbsent.then() callback` (L288-L288) - Function
  - `src.modules.inventory.repository.stockLevelRepository.findManyByProductIds` (L296-L297) - Method
  - `src.modules.inventory.repository.stockLevelRepository.findManyByProductIds.productId.$in.productIds.map() callback` (L297-L297) - Function
  - `src.modules.inventory.repository.stockLevelRepository.findByProductId` (L303-L307) - Method
  - `src.modules.inventory.repository.stockLevelRepository.deleteByProductId` (L317-L321) - Method
  - `src.modules.inventory.repository.stockLevelRepository.deleteByProductId.then() callback` (L321-L321) - Function
  - `src.modules.inventory.repository.stockLevelRepository.applyDelta` (L338-L364) - Method
  - `src.modules.inventory.repository.stockLevelRepository.applyDelta.then() callback` (L364-L364) - Function
  - `src.modules.inventory.repository.stockLevelRepository.stockBoard` (L379-L403) - Method
  - `src.modules.inventory.repository.stockLevelRepository.stockBoard.then() callback` (L392-L402) - Function
  - `src.modules.inventory.repository.stockLevelRepository.stockBoard.then() callback.items.rows.map() callback` (L393-L400) - Function
  - `src.modules.inventory.repository.stockLevelRepository.setBackorderLimit` (L413-L425) - Method
  - `src.modules.inventory.repository.stockLevelRepository.setBackorderLimit.then() callback` (L425-L425) - Function
  - `src.modules.inventory.repository.stockLevelRepository.preorderBoard` (L435-L473) - Method
  - `src.modules.inventory.repository.stockLevelRepository.preorderBoard.then() callback` (L454-L472) - Function
  - `src.modules.inventory.repository.stockLevelRepository.preorderBoard.then() callback.then() callback` (L457-L470) - Function
  - `src.modules.inventory.repository.stockLevelRepository.preorderBoard.then() callback.then() callback.items.rows.map() callback` (L458-L468) - Function
  - `src.modules.inventory.repository.stockLevelRepository.lowAvailabilityProductIds` (L485-L490) - Method
  - `src.modules.inventory.repository.stockLevelRepository.lowAvailabilityProductIds.then() callback` (L490-L490) - Function
  - `src.modules.inventory.repository.stockLevelRepository.lowAvailabilityProductIds.then() callback.rows.map() callback` (L490-L490) - Function
  - `src.modules.inventory.repository.stockLevelRepository.sumReserved` (L497-L500) - Method
  - `src.modules.inventory.repository.stockLevelRepository.sumReserved.then() callback` (L500-L500) - Function
- `src/modules/inventory/services/availability.ts`
  - `src.modules.inventory.services.availability.judge` (L72-L113) - Class
  - `src.modules.inventory.services.availability.judge.then() callback` (L76-L113) - Function
  - `src.modules.inventory.services.availability.judge.then() callback.products.map() callback` (L80-L112) - Function
  - `src.modules.inventory.services.availability.build.then() callback.entries` (L123-L123) - Class
  - `src.modules.inventory.services.availability.build.then() callback.entries.judged.map() callback` (L123-L123) - Function
  - `src.modules.inventory.services.availability.build.then() callback.entries.map() callback` (L125-L130) - Function
  - `src.modules.inventory.services.availability.liveAvailabilityOf` (L227-L245) - Class
  - `src.modules.inventory.services.availability.liveAvailabilityOf.then() callback` (L231-L244) - Function
  - `src.modules.inventory.services.availability.liveAvailabilityOf.then() callback.judged.map() callback` (L234-L242) - Function
- `src/modules/inventory/services/levels.ts`
  - `src.modules.inventory.services.levels.openLevel` (L39-L40) - Class
  - `src.modules.inventory.services.levels.openLevel.then() callback` (L40-L40) - Function
  - `src.modules.inventory.services.levels.availableFor` (L70-L84) - Class
  - `src.modules.inventory.services.levels.availableFor.then() callback` (L75-L84) - Function
  - `src.modules.inventory.services.levels.availableFor.then() callback.levels.map() callback` (L83-L83) - Function
  - `src.modules.inventory.services.levels.listPreorders.items.items.map() callback` (L109-L119) - Function
  - `src.modules.inventory.services.levels.listLevels.items.items.map() callback` (L151-L152) - Function
  - `src.modules.inventory.services.levels.lowStockCount` (L185-L189) - Class
  - `src.modules.inventory.services.levels.lowStockCount.then() callback` (L189-L189) - Function
- `src/modules/inventory/services/reserve.ts`
  - `src.modules.inventory.services.reserve.OwedRefused` (L86-L86) - Class
  - `src.modules.inventory.services.reserve.takeSpillLine.parts.withTransaction() callback` (L123-L164) - Function
  - `src.modules.inventory.services.reserve.takeSpillLine.parts` (L123-L168) - Class
  - `src.modules.inventory.services.reserve.takeSpillLine.parts.catch() callback` (L164-L168) - Function
  - `src.modules.inventory.services.reserve.takeLine.taken` (L200-L209) - Class
  - `src.modules.inventory.services.reserve.takeLine.taken.withTransaction() callback` (L200-L209) - Function
- `src/modules/tasks/services/overdue.ts`
  - `src.modules.tasks.services.overdue.claimAndAnnounce` (L25-L33) - Class
  - `src.modules.tasks.services.overdue.claimAndAnnounce.announceInTransaction() callback` (L29-L33) - Function
  - `src.modules.tasks.services.overdue.claimAndAnnounce.then() callback` (L33-L33) - Function
- `src/modules/zammad/client.ts`
  - `src.modules.zammad.client.findTicketByRef.then() callback.ticket` (L321-L321) - Class
  - `src.modules.zammad.client.findTicketByRef.then() callback.ticket.found.find() callback` (L321-L321) - Function

### Scenario Seed Composition & Module Fixture Registry
The heart of the subsystem. Each per-module file (blank.ts, products.ts, notes.ts, addresses.ts, locales.ts, access-model.ts, furnished.scenario.ts, shop.scenario.ts) exports a seed() function and a ModuleFixtureEntry. module-fixtures.ts collects all entries into the moduleFixtures table, derives asWaveEntries for topological scheduling (ensuring dependencies are seeded before dependents), exposes baselineModuleFixtures for the minimal blank subset, and defines historyEdits for the drive() sequence. The compile-time assertion in check.ts guarantees every fixture key maps to an enabled module. seedBlank establishes the access model, named accounts, and baseline-marked fixtures; furnished.scenario.ts and shop.scenario.ts layer the full product catalog, notes, addresses, locales, and drive history on top.

**Related Classes/Methods**:

- `scenarios.module-fixtures.asWaveEntries`:59-67
- `scenarios.blank.seedBlank`:23-31
- `scenarios.products.seedProductsCollection`:492-502
- `scenarios.access-model.seedAccessModel`:24-41

**Source Files:**

- `scenarios/access-model.ts`
  - `scenarios.access-model.seedAccessModel` (L24-L41) - Class
  - `scenarios.access-model.then() callback` (L27-L39) - Function
  - `scenarios.access-model.seedAccessModel.then() callback.PERSONA_NAMES.flatMap() callback` (L29-L37) - Function
  - `scenarios.access-model.seedAccessModel.then() callback.PERSONA_NAMES.flatMap() callback.memberships.map() callback` (L30-L36) - Function
  - `scenarios.access-model.seedAccessModel.then() callback` (L41-L41) - Function
- `scenarios/addresses.ts`
  - `scenarios.addresses.seedAddressBooksCollection` (L103-L106) - Class
  - `scenarios.addresses.seedAddressBooksCollection.addressBookFixtures.map() callback` (L105-L105) - Function
- `scenarios/blank.ts`
  - `scenarios.blank.seedBlank` (L23-L31) - Class
  - `scenarios.blank.then() callback` (L25-L29) - Function
  - `scenarios.blank.seedBlank.then() callback` (L31-L31) - Function
- `scenarios/furnished.scenario.ts`
  - `scenarios.furnished.scenario.seedFurnished` (L24-L27) - Class
  - `scenarios.furnished.scenario.then() callback` (L26-L26) - Function
  - `scenarios.furnished.scenario.seedFurnished.then() callback` (L27-L27) - Function
- `scenarios/locales.ts`
  - `scenarios.locales.seedLocalesCollection.languages` (L229-L231) - Class
  - `scenarios.locales.seedLocalesCollection.languages.localeFixtures.map() callback` (L230-L230) - Function
  - `scenarios.locales.seedLocalesCollection.entries` (L232-L234) - Class
  - `scenarios.locales.seedLocalesCollection.entries.localeEntryFixtures.map() callback` (L233-L233) - Function
- `scenarios/module-fixtures.ts`
  - `scenarios.module-fixtures.ModuleFixtureEntry` (L16-L36) - Interface
  - `scenarios.module-fixtures.asWaveEntries` (L59-L67) - Class
  - `scenarios.module-fixtures.asWaveEntries.map() callback` (L63-L66) - Function
  - `scenarios.module-fixtures.baselineModuleFixtures` (L87-L97) - Class
  - `scenarios.module-fixtures.baselineModuleFixtures.filter() callback` (L96-L96) - Function
- `scenarios/notes.ts`
  - `scenarios.notes.seedNoteCollection` (L70-L71) - Class
  - `scenarios.notes.seedNoteCollection.noteFixtures.map() callback` (L71-L71) - Function
- `scenarios/products.ts`
  - `scenarios.products.ProductCopy` (L49-L54) - Interface
  - `scenarios.products.writeSeedTranslations` (L459-L474) - Class
  - `scenarios.products.writeSeedTranslations.then() callback` (L465-L473) - Function
  - `scenarios.products.writeSeedTranslations.then() callback.then() callback` (L472-L472) - Function
  - `scenarios.products.seedProductsCollection` (L492-L502) - Class
  - `scenarios.products.seedProductsCollection.productFixtures.map() callback` (L493-L493) - Function
  - `scenarios.products.seedProductsCollection.then() callback` (L494-L501) - Function
  - `scenarios.products.seedProductsCollection.then() callback.productFixtures.map() callback` (L496-L499) - Function
  - `scenarios.products.seedProductsCollection.then() callback.then() callback` (L501-L501) - Function
- `scenarios/seed.ts`
  - `scenarios.seed.SeedRepository` (L19-L24) - Interface
  - `scenarios.seed.OwnedSeedRepository` (L29-L34) - Interface
  - `scenarios.seed.insertIfAbsentBy` (L49-L56) - Class
  - `scenarios.seed.insertIfAbsentBy.then() callback` (L54-L55) - Function
  - `scenarios.seed.insertIfAbsentBy.then() callback.then() callback` (L55-L55) - Function
  - `scenarios.seed.insertIfAbsent` (L64-L68) - Class
  - `scenarios.seed.insertIfAbsent.insertIfAbsentBy() callback` (L68-L68) - Function
  - `scenarios.seed.insertIfAbsentForOwner` (L80-L84) - Class
  - `scenarios.seed.insertIfAbsentForOwner.insertIfAbsentBy() callback` (L84-L84) - Function
- `scenarios/users.ts`
  - `scenarios.users.namedUsers` (L152-L152) - Class
  - `scenarios.users.namedUsers.PERSONA_NAMES.map() callback` (L152-L152) - Function
  - `scenarios.users.seedUsersCollection` (L222-L223) - Class
  - `scenarios.users.seedUsersCollection.userFixtures.map() callback` (L223-L223) - Function
  - `scenarios.users.seedNamedUsersCollection` (L229-L230) - Class
  - `scenarios.users.seedNamedUsersCollection.namedUsers.map() callback` (L230-L230) - Function
- `scenarios/waves.ts`
  - `scenarios.waves.WaveEntry` (L11-L16) - Interface
  - `scenarios.waves.runInWaves` (L60-L68) - Class
  - `scenarios.waves.runInWaves.wave.map() callback` (L65-L65) - Function
- `scenarios/webhooks.ts`
  - `scenarios.webhooks.seedWebhooksCollection` (L57-L81) - Class
  - `scenarios.webhooks.seedWebhooksCollection.then() callback` (L80-L80) - Function
- `scenarios/wishlist.ts`
  - `scenarios.wishlist.seedWishlistsCollection` (L36-L39) - Class
  - `scenarios.wishlist.seedWishlistsCollection.wishlistFixtures.map() callback` (L38-L38) - Function

### Cross-Module Service Orchestration & Ops Tooling
The read-path and operational surface that validates seeded data through real business flows. Cart services (checkout.placeLinesOf, preorder.backorderIdsOf) exercise the inventory domain against scenario-seeded stock levels. The reencrypt ops script (scripts.ops.reencrypt.main, runAll) performs at-rest data re-encryption across collections — a maintenance operation that must respect the fixture data shape. Webhooks (findEnabledIdsAmong) and Zammad integration (oldestPendingContactAgeSeconds, _zammadHandoverFallbacks) represent the external-facing service layer that scenarios must also seed. This group is the consumer side of the fixture contract: it proves that seeded data is sufficient for end-to-end business operations.

**Related Classes/Methods**:

- `src.modules.cart.services.checkout.placeLinesOf`:465-478
- `src.modules.cart.services.preorder.backorderIdsOf`:43-50
- `scripts.ops.reencrypt.main`:58-77
- `src.modules.webhooks.repository.findEnabledIdsAmong`:69-74
- `src.modules.zammad.metrics._zammadContactsOldestPendingSeconds`:23-30

**Source Files:**

- `scripts/ops/reencrypt.ts`
  - `scripts.ops.reencrypt.runAll` (L48-L55) - Class
  - `scripts.ops.reencrypt.runAll.then() callback` (L54-L54) - Function
  - `scripts.ops.reencrypt.main` (L58-L77) - Class
  - `scripts.ops.reencrypt.then() callback` (L60-L60) - Function
  - `scripts.ops.reencrypt.main.then() callback` (L61-L77) - Function
  - `scripts.ops.reencrypt.main.then() callback.found.flatMap() callback` (L66-L67) - Function
  - `scripts.ops.reencrypt.then() callback.found` (L66-L68) - Class
  - `scripts.ops.reencrypt.main.then() callback.found.flatMap() callback.map() callback` (L67-L67) - Function
- `src/modules/cart/services/checkout.ts`
  - `src.modules.cart.services.checkout.placeLinesOf` (L465-L478) - Class
  - `src.modules.cart.services.checkout.placeLinesOf.joined.map() callback` (L467-L477) - Function
  - `src.modules.cart.services.checkout.runCheckout.positionByProduct` (L654-L658) - Class
  - `src.modules.cart.services.checkout.runCheckout.positionByProduct.lines.map() callback` (L655-L655) - Function
- `src/modules/cart/services/preorder.ts`
  - `src.modules.cart.services.preorder.preorderIdsOf` (L28-L35) - Class
  - `src.modules.cart.services.preorder.preorderIdsOf.lines.filter() callback` (L33-L33) - Function
  - `src.modules.cart.services.preorder.preorderIdsOf.map() callback` (L34-L34) - Function
  - `src.modules.cart.services.preorder.backorderIdsOf` (L43-L50) - Class
  - `src.modules.cart.services.preorder.backorderIdsOf.lines.filter() callback` (L48-L48) - Function
  - `src.modules.cart.services.preorder.backorderIdsOf.map() callback` (L49-L49) - Function
- `src/modules/inventory/services/admin.ts`
  - `src.modules.inventory.services.admin.levelFor` (L33-L36) - Class
  - `src.modules.inventory.services.admin.levelFor.then() callback` (L36-L36) - Function
  - `src.modules.inventory.services.admin.receiveAndAllocate` (L50-L68) - Class
  - `src.modules.inventory.services.admin.receiveAndAllocate.withTransaction() callback` (L56-L63) - Function
  - `src.modules.inventory.services.admin.receiveAndAllocate.withTransaction() callback.then() callback.then() callback` (L63-L63) - Function
  - `src.modules.inventory.services.admin.receiveAndAllocate.then() callback` (L64-L68) - Function
  - `src.modules.inventory.services.admin.receiveAndAllocate.then() callback.then() callback` (L67-L67) - Function
  - `src.modules.inventory.services.admin.AdminStockTransition` (L74-L92) - Interface
  - `src.modules.inventory.services.admin.applyAdminStockTransition` (L98-L142) - Class
  - `src.modules.inventory.services.admin.applyAdminStockTransition.then() callback` (L114-L142) - Function
  - `src.modules.inventory.services.admin.applyAdminStockTransition.then() callback.applied.then() callback` (L121-L141) - Function
  - `src.modules.inventory.services.admin.applyAdminStockTransition.then() callback.applied.then() callback.then() callback` (L128-L140) - Function
  - `src.modules.inventory.services.admin.receive` (L154-L169) - Class
  - `src.modules.inventory.services.admin.receive.buildAuditMetadata` (L168-L168) - Method
  - `src.modules.inventory.services.admin.adjust` (L181-L214) - Class
  - `src.modules.inventory.services.admin.adjust.onFailure.then() callback` (L202-L211) - Function
  - `src.modules.inventory.services.admin.adjust.buildAuditMetadata` (L213-L213) - Method
- `src/modules/inventory/services/availability.ts`
  - `src.modules.inventory.services.availability.forgetAvailability` (L291-L292) - Class
  - `src.modules.inventory.services.availability.forgetAvailability.map() callback` (L292-L292) - Function
- `src/modules/inventory/services/reserve.ts`
  - `src.modules.inventory.services.reserve.giveBack` (L38-L49) - Class
  - `src.modules.inventory.services.reserve.giveBack.then() callback` (L40-L40) - Function
  - `src.modules.inventory.services.reserve.giveBack.catch() callback` (L41-L49) - Function
  - `src.modules.inventory.services.reserve.inLockOrder` (L62-L64) - Class
  - `src.modules.inventory.services.reserve.inLockOrder.lines.toSorted() callback` (L64-L64) - Function
  - `src.modules.inventory.services.reserve.HoldClaimed` (L89-L89) - Class
  - `src.modules.inventory.services.reserve.owedPartsOf` (L180-L188) - Class
  - `src.modules.inventory.services.reserve.owedPartsOf.parts.filter() callback` (L187-L187) - Function
  - `src.modules.inventory.services.reserve.owedPartsOf.map() callback` (L188-L188) - Function
- `src/modules/inventory/services/returns.ts`
  - `src.modules.inventory.services.returns.restockReturnedLines` (L26-L39) - Class
  - `src.modules.inventory.services.returns.then() callback` (L33-L37) - Function
  - `src.modules.inventory.services.returns.restockReturnedLines.then() callback.lines.map() callback` (L35-L35) - Function
  - `src.modules.inventory.services.returns.restockReturnedLines.then() callback` (L39-L39) - Function
- `src/modules/webhooks/repository.ts`
  - `src.modules.webhooks.repository.findEnabledIdsAmong` (L69-L74) - Class
  - `src.modules.webhooks.repository.findEnabledIdsAmong._id.$in.ids.map() callback` (L71-L71) - Function
  - `src.modules.webhooks.repository.findEnabledIdsAmong.then() callback` (L74-L74) - Function
  - `src.modules.webhooks.repository.findEnabledIdsAmong.then() callback.rows.map() callback` (L74-L74) - Function
- `src/modules/webhooks/services/reencrypt.ts`
  - `src.modules.webhooks.services.reencrypt.fieldsOf` (L14-L20) - Class
  - `src.modules.webhooks.services.reencrypt.fieldsOf.subscription.secrets.map() callback` (L15-L20) - Function
- `src/modules/zammad/metrics.ts`
  - `src.modules.zammad.metrics._zammadContactsOldestPendingSeconds` (L23-L30) - Class
  - `src.modules.zammad.metrics._zammadContactsOldestPendingSeconds.collect` (L27-L29) - Method
  - `src.modules.zammad.metrics._zammadHandoverFallbacks` (L37-L44) - Class
  - `src.modules.zammad.metrics._zammadHandoverFallbacks.collect` (L41-L43) - Method
- `src/modules/zammad/repository.ts`
  - `src.modules.zammad.repository.oldestPendingContactAgeSeconds` (L223-L232) - Class
  - `src.modules.zammad.repository.oldestPendingContactAgeSeconds.then() callback` (L230-L231) - Function
  - `src.modules.zammad.repository.addEraseJob.targets.job.zammadUserIds.map() callback` (L411-L411) - Function
