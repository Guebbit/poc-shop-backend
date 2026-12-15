---
tags:
  - 2brain
  - 2brain/arch
  - project/target-repo
type: architecture
component: Kernel_Outbox_Module_Repository_Layer
---

```mermaid
graph LR
    Inventory_Reservation_Hold_Domain_Layer["Inventory Reservation & Hold Domain Layer"]
    Transactional_Outbox_Multi_Module_Repository_Write_Path["Transactional Outbox & Multi-Module Repository Write Path"]
    Persistence_Serialization_Money_Field_Infrastructure["Persistence Serialization & Money-Field Infrastructure"]
    Inventory_Reservation_Hold_Domain_Layer -- "Transactional event enqueue and post-commit relay kick" --> Transactional_Outbox_Multi_Module_Repository_Write_Path
    Inventory_Reservation_Hold_Domain_Layer -- "Serialization transform wiring for stock and reservation read shapes" --> Persistence_Serialization_Money_Field_Infrastructure
    Transactional_Outbox_Multi_Module_Repository_Write_Path -- "Async domain event delivery to inventory cache-invalidation listeners" --> Inventory_Reservation_Hold_Domain_Layer
    Transactional_Outbox_Multi_Module_Repository_Write_Path -- "Outbox schema serialization contract" --> Persistence_Serialization_Money_Field_Infrastructure
```

## Details

The kernel's transactional outbox (enqueueOutboxEvent) and the per-module repository implementations (account, tasks, webhooks, etc.) that scenario seeds call to write rows. The outbox ensures that every seed write that should emit a domain event does so atomically with the row insert, so the drive() history and downstream event consumers see a consistent state. The serialize/transform layer shapes raw Mongoose documents into the API response shape that flow runners assert against. 38 leaf clusters, 256 symbols across 41 files.

### Inventory Reservation & Hold Domain Layer
Owns the inventory module's three collections (stock levels, stock movements, reservations) and the pure domain arithmetic for hold-line manipulation. The repository exposes reservationRepository (claim status, extend expiry, count held past deadline) and StockLevelRow/PreorderLevelRow read shapes. The domain layer (hold-lines.ts) provides takeFromHold and withAdded—pure functions that compute partial-shipment and top-up line arithmetic without a database, so the counters the repository writes are provably correct. metrics.ts contributes _inventoryOverdueHolds for observability of stale reservations. This sub-component is the write path for stock mutations and the read path for hold state that delivery and returns services depend on.

**Related Classes/Methods**:

- `src.modules.inventory.repository.reservationRepository`:527-813
- `src.modules.inventory.domain.hold-lines.withAdded`:98-106
- `src.modules.inventory.metrics._inventoryOverdueHolds`:62-73

**Source Files:**

- `src/modules/inventory/domain/hold-lines.ts`
  - `src.modules.inventory.domain.hold-lines.HoldLine` (L14-L18) - Interface
  - `src.modules.inventory.domain.hold-lines.HoldTake` (L21-L26) - Interface
  - `src.modules.inventory.domain.hold-lines.takeFromHold.toLines` (L77-L84) - Class
  - `src.modules.inventory.domain.hold-lines.takeFromHold.toLines.filter() callback` (L79-L79) - Function
  - `src.modules.inventory.domain.hold-lines.takeFromHold.toLines.map() callback` (L80-L84) - Function
  - `src.modules.inventory.domain.hold-lines.withAdded` (L98-L106) - Class
  - `src.modules.inventory.domain.hold-lines.withAdded.filter() callback` (L105-L105) - Function
- `src/modules/inventory/metrics.ts`
  - `src.modules.inventory.metrics._inventoryOverdueHolds` (L62-L73) - Class
  - `src.modules.inventory.metrics._inventoryOverdueHolds.collect` (L66-L72) - Method
- `src/modules/inventory/repository.ts`
  - `src.modules.inventory.repository.StockLevelRow` (L117-L124) - Interface
  - `src.modules.inventory.repository.PreorderLevelRow` (L136-L146) - Interface
  - `src.modules.inventory.repository.toReservationItems` (L154-L161) - Class
  - `src.modules.inventory.repository.toReservationItems.lines.map() callback` (L157-L161) - Function
  - `src.modules.inventory.repository.reservationRepository` (L527-L813) - Class
  - `src.modules.inventory.repository.reservationRepository.insertHold` (L581-L593) - Method
  - `src.modules.inventory.repository.reservationRepository.insertHold.then() callback` (L589-L589) - Function
  - `src.modules.inventory.repository.reservationRepository.insertHold.catch() callback` (L590-L593) - Function
  - `src.modules.inventory.repository.reservationRepository.findByOrderId` (L600-L601) - Method
  - `src.modules.inventory.repository.reservationRepository.claimStatus` (L613-L623) - Method
  - `src.modules.inventory.repository.reservationRepository.findOpenByOrderId` (L632-L636) - Method
  - `src.modules.inventory.repository.reservationRepository.replaceItems` (L648-L660) - Method
  - `src.modules.inventory.repository.reservationRepository.topUpItems` (L673-L727) - Method
  - `src.modules.inventory.repository.reservationRepository.topUpItems.then() callback` (L678-L727) - Function
  - `src.modules.inventory.repository.topUpItems.then() callback.then() callback` (L693-L693) - Function
  - `src.modules.inventory.repository.topUpItems.then() callback.items` (L695-L708) - Class
  - `src.modules.inventory.repository.reservationRepository.topUpItems.then() callback.items.hold.items.map() callback` (L697-L701) - Function
  - `src.modules.inventory.repository.reservationRepository.topUpItems.then() callback.items.added.map() callback` (L703-L707) - Function
  - `src.modules.inventory.repository.reservationRepository.topUpItems.then() callback.then() callback` (L726-L726) - Function
  - `src.modules.inventory.repository.reservationRepository.findPaidPreorderHolds` (L738-L746) - Method
  - `src.modules.inventory.repository.reservationRepository.findExpired` (L756-L761) - Method
  - `src.modules.inventory.repository.reservationRepository.countHeldPastDeadline` (L772-L773) - Method
  - `src.modules.inventory.repository.reservationRepository.pushItems` (L786-L794) - Method
  - `src.modules.inventory.repository.reservationRepository.pushItems.then() callback` (L794-L794) - Function
  - `src.modules.inventory.repository.reservationRepository.extendExpiry` (L805-L812) - Method
- `src/modules/inventory/services/holds.ts`
  - `src.modules.inventory.services.holds.serveQueueAfter` (L36-L51) - Class
  - `src.modules.inventory.services.holds.serveQueueAfter.then() callback` (L50-L50) - Function
  - `src.modules.inventory.services.holds.claimAndApply.claimAndMove` (L76-L82) - Class
  - `src.modules.inventory.services.holds.claimAndApply.claimAndMove.then() callback` (L77-L82) - Function
  - `src.modules.inventory.services.holds.claimAndApply.claimAndMove.then() callback.then() callback` (L81-L81) - Function
  - `src.modules.inventory.services.holds.commitWithin` (L216-L257) - Class
  - `src.modules.inventory.services.holds.commitWithin.then() callback` (L248-L248) - Function
  - `src.modules.inventory.services.holds.takeLines` (L334-L360) - Class
  - `src.modules.inventory.services.holds.takeLines.then() callback` (L341-L360) - Function
  - `src.modules.inventory.services.holds.takeLines.then() callback.then() callback` (L354-L359) - Function
  - `src.modules.inventory.services.holds.takeLines.then() callback.then() callback.then() callback` (L358-L358) - Function
  - `src.modules.inventory.services.holds.shipLinesForOrder` (L376-L389) - Class
  - `src.modules.inventory.services.holds.shipLinesForOrder.then() callback` (L381-L389) - Function
  - `src.modules.inventory.services.holds.shipLinesForOrder.then() callback.then() callback` (L385-L388) - Function
  - `src.modules.inventory.services.holds.extendHoldForOrder` (L502-L505) - Class
  - `src.modules.inventory.services.holds.extendHoldForOrder.then() callback` (L505-L505) - Function
  - `src.modules.inventory.services.holds.isHoldReleased` (L517-L518) - Class
  - `src.modules.inventory.services.holds.isHoldReleased.then() callback` (L518-L518) - Function
  - `src.modules.inventory.services.holds.isStockBoundToOrder` (L530-L533) - Class
  - `src.modules.inventory.services.holds.isStockBoundToOrder.then() callback` (L533-L533) - Function
- `src/modules/inventory/services/top-up.ts`
  - `src.modules.inventory.services.top-up.linesOf` (L75-L79) - Class
  - `src.modules.inventory.services.top-up.linesOf.taken.flatMap() callback` (L76-L79) - Function
  - `src.modules.inventory.services.top-up.reserveMoreForOrder` (L93-L109) - Class
  - `src.modules.inventory.services.top-up.reserveMoreForOrder.lines.toSorted() callback` (L100-L100) - Function

### Transactional Outbox & Multi-Module Repository Write Path
The largest sub-component. It contains the kernel outbox (enqueueOutboxEvent, relay head-selection, lease/claim, backoff) that makes every domain event a row in the same MongoDB transaction as the business write, and the per-module repository implementations that scenario seeds and services call to persist state: account (verification tokens, sessions, family activity, PII), delivery (reship, announce, found), and the remaining module repositories. The outbox's enqueueOutboxEvent is the single choke-point: a ClientSession is mandatory, so an event row is invisible to the relay until the caller's transaction commits. The repository layer (e.g., issueVerificationToken, spendVerificationToken, removeAllSessions) is the write surface that the outbox wraps. Together they guarantee that drive() history and downstream event consumers observe a consistent, ordered state.

**Related Classes/Methods**:

- `src.kernel.outbox.enqueueOutboxEvent`:161-173
- `src.modules.account.repository.issueVerificationToken`:530-535
- `src.modules.account.repository.removeAllSessions`:436-440

**Source Files:**

- `src/kernel/outbox.ts`
  - `src.kernel.outbox.enqueueOutboxEvent` (L161-L173) - Class
  - `src.kernel.outbox.enqueueOutboxEvent.then() callback` (L173-L173) - Function
- `src/modules/account/repository.ts`
  - `src.modules.account.repository.deleteById` (L89-L93) - Class
  - `src.modules.account.repository.deleteById.then() callback` (L93-L93) - Function
  - `src.modules.account.repository.deleteByUserId` (L103-L113) - Class
  - `src.modules.account.repository.deleteByUserId.then() callback` (L108-L112) - Function
  - `src.modules.account.repository.deleteByUserId.then() callback.then() callback` (L112-L112) - Function
  - `src.modules.account.repository.deleteByUserId.then() callback.then() callback.rows.map() callback` (L112-L112) - Function
  - `src.modules.account.repository.removeSessionFamily` (L275-L279) - Class
  - `src.modules.account.repository.removeSessionFamily.then() callback` (L279-L279) - Function
  - `src.modules.account.repository.removeSessionFamilyExcept` (L288-L300) - Class
  - `src.modules.account.repository.removeSessionFamilyExcept.then() callback` (L300-L300) - Function
  - `src.modules.account.repository.FamilyActivity` (L303-L310) - Interface
  - `src.modules.account.repository.findLiveFamilyRow` (L322-L338) - Class
  - `src.modules.account.repository.findLiveFamilyRow.then() callback` (L338-L338) - Function
  - `src.modules.account.repository.sessionFamilyActivity` (L351-L383) - Class
  - `src.modules.account.repository.sessionFamilyActivity.then() callback` (L369-L383) - Function
  - `src.modules.account.repository.sessionFamilyActivity.then() callback.lastActiveAt.rows.map() callback` (L378-L378) - Function
  - `src.modules.account.repository.sessionFamilyActivity.then() callback.startedAt.rows.map() callback` (L380-L380) - Function
  - `src.modules.account.repository.touchSessionFamily` (L394-L414) - Class
  - `src.modules.account.repository.touchSessionFamily.then() callback` (L414-L414) - Function
  - `src.modules.account.repository.removeSessionFamilyByHash` (L424-L427) - Class
  - `src.modules.account.repository.removeSessionFamilyByHash.then() callback` (L425-L426) - Function
  - `src.modules.account.repository.removeAllSessions` (L436-L440) - Class
  - `src.modules.account.repository.removeAllSessions.then() callback` (L440-L440) - Function
  - `src.modules.account.repository.NewVerificationToken` (L479-L486) - Interface
  - `src.modules.account.repository.upsertLiveToken` (L495-L522) - Class
  - `src.modules.account.repository.upsertLiveToken.catch() callback` (L513-L520) - Function
  - `src.modules.account.repository.upsertLiveToken.then() callback` (L521-L521) - Function
  - `src.modules.account.repository.issueVerificationToken` (L530-L535) - Class
  - `src.modules.account.repository.issueVerificationToken.then() callback` (L535-L535) - Function
  - `src.modules.account.repository.removeVerificationTokens` (L581-L588) - Class
  - `src.modules.account.repository.removeVerificationTokens.then() callback` (L588-L588) - Function
  - `src.modules.account.repository.lastVerificationTokenSentAt` (L597-L606) - Class
  - `src.modules.account.repository.lastVerificationTokenSentAt.then() callback` (L606-L606) - Function
  - `src.modules.account.repository.removeAllVerificationTokens` (L630-L634) - Class
  - `src.modules.account.repository.removeAllVerificationTokens.then() callback` (L634-L634) - Function
  - `src.modules.account.repository.upsertErasureLedgerRow` (L670-L723) - Class
  - `src.modules.account.repository.upsertErasureLedgerRow.catch() callback` (L718-L721) - Function
  - `src.modules.account.repository.upsertErasureLedgerRow.then() callback` (L722-L722) - Function
- `src/modules/account/services/profile.ts`
  - `src.modules.account.services.profile.writeProfile.announceWithdrawal` (L79-L87) - Class
  - `src.modules.account.services.profile.writeProfile.announceWithdrawal.<function>` (L80-L86) - Function
- `src/modules/delivery/domain/reship.ts`
  - `src.modules.delivery.domain.reship.planReopening` (L37-L59) - Class
  - `src.modules.delivery.domain.reship.planReopening.map() callback` (L58-L58) - Function
- `src/modules/delivery/pii.ts`
  - `src.modules.delivery.pii.decryptDestination` (L58-L61) - Class
  - `src.modules.delivery.pii.decryptDestination.mapDestination() callback` (L59-L60) - Function
- `src/modules/delivery/presenter.ts`
  - `src.modules.delivery.presenter.presentLines` (L30-L38) - Class
  - `src.modules.delivery.presenter.presentLines.lines.map() callback` (L31-L38) - Function
- `src/modules/delivery/services/announce.ts`
  - `src.modules.delivery.services.announce.shipmentPayload.lines.shipment.lines.map() callback` (L35-L35) - Function
  - `src.modules.delivery.services.announce.announceShipped` (L46-L78) - Class
  - `src.modules.delivery.services.announce.announceShipped.then() callback` (L68-L77) - Function
  - `src.modules.delivery.services.announce.announceDelivered` (L87-L114) - Class
  - `src.modules.delivery.services.announce.announceDelivered.then() callback` (L107-L113) - Function
  - `src.modules.delivery.services.announce.LossNotice` (L117-L128) - Interface
  - `src.modules.delivery.services.announce.announceLost` (L139-L178) - Class
  - `src.modules.delivery.services.announce.announceLost.then() callback` (L162-L176) - Function
  - `src.modules.delivery.services.announce.announceHeld` (L220-L251) - Class
  - `src.modules.delivery.services.announce.announceHeld.then() callback` (L251-L251) - Function
  - `src.modules.delivery.services.announce.announceReleased` (L259-L284) - Class
  - `src.modules.delivery.services.announce.announceReleased.then() callback` (L274-L283) - Function
  - `src.modules.delivery.services.announce.announceDelayed` (L334-L356) - Class
  - `src.modules.delivery.services.announce.announceDelayed.then() callback` (L354-L355) - Function
- `src/modules/delivery/services/found.ts`
  - `src.modules.delivery.services.found.restoreLostShipment.origin` (L154-L154) - Class
  - `src.modules.delivery.services.found.restoreLostShipment.origin.orders.find() callback` (L154-L154) - Function
- `src/modules/delivery/services/holds.ts`
  - `src.modules.delivery.services.holds.holdFulfillmentOrder` (L169-L181) - Class
  - `src.modules.delivery.services.holds.holdFulfillmentOrder.guarded() callback` (L177-L177) - Function
  - `src.modules.delivery.services.holds.releaseFulfillmentOrder` (L189-L200) - Class
  - `src.modules.delivery.services.holds.releaseFulfillmentOrder.guarded() callback` (L196-L196) - Function
- `src/modules/delivery/services/lost.ts`
  - `src.modules.delivery.services.lost.lostAct.lines` (L97-L100) - Class
  - `src.modules.delivery.services.lost.lostAct.lines.shipment.lines.map() callback` (L97-L100) - Function
- `src/modules/delivery/services/progress.ts`
  - `src.modules.delivery.services.progress.settleOrder` (L85-L95) - Class
  - `src.modules.delivery.services.progress.settleOrder.then() callback` (L91-L95) - Function
- `src/modules/delivery/services/read.ts`
  - `src.modules.delivery.services.read.remainderOptions` (L189-L205) - Class
  - `src.modules.delivery.services.read.remainderOptions.then() callback` (L190-L205) - Function
- `src/modules/delivery/services/reencrypt.ts`
  - `src.modules.delivery.services.reencrypt.fieldsOf` (L15-L28) - Class
  - `src.modules.delivery.services.reencrypt.fieldsOf.POSTAL_ADDRESS_FIELDS.flatMap() callback` (L16-L28) - Function
- `src/modules/delivery/services/reship.ts`
  - `src.modules.delivery.services.reship.reopenForReplacement.reopenings` (L76-L84) - Class
  - `src.modules.delivery.services.reship.reopenForReplacement.reopenings.orders.map() callback` (L77-L82) - Function
  - `src.modules.delivery.services.reship.reopenForReplacement.owed` (L89-L91) - Class
  - `src.modules.delivery.services.reship.reopenForReplacement.owed.taken.filter() callback` (L90-L90) - Function
  - `src.modules.delivery.services.reship.reopenForReplacement.owed.map() callback` (L91-L91) - Function
- `src/modules/delivery/services/split.ts`
  - `src.modules.delivery.services.split.withoutAllocated` (L43-L57) - Class
  - `src.modules.delivery.services.split.withoutAllocated.lines.map() callback` (L50-L53) - Function
  - `src.modules.delivery.services.split.withoutAllocated.filter() callback` (L55-L55) - Function
  - `src.modules.delivery.services.split.splitAct.covers` (L100-L103) - Class
  - `src.modules.delivery.services.split.splitAct.covers.held.lines.every() callback` (L100-L103) - Function
- `src/modules/payments/services/return-refunds.ts`
  - `src.modules.payments.services.return-refunds.announceShort` (L83-L102) - Class
  - `src.modules.payments.services.return-refunds.announceShort.then() callback` (L102-L102) - Function
- `src/modules/products/domain/availability.ts`
  - `src.modules.products.domain.availability.AvailabilityTerms` (L19-L26) - Interface
  - `src.modules.products.domain.availability.AvailabilityCounts` (L29-L36) - Interface
  - `src.modules.products.domain.availability.AvailabilityFacts` (L39-L48) - Interface
- `src/modules/products/domain/backorder.ts`
  - `src.modules.products.domain.backorder.BackorderFacts` (L12-L17) - Interface
- `src/modules/products/domain/preorder.ts`
  - `src.modules.products.domain.preorder.PreorderFacts` (L10-L17) - Interface
- `src/modules/products/model.ts`
  - `src.modules.products.model.zodProductCreateSchema` (L172-L174) - Class
  - `src.modules.products.model.zodProductCreateSchema.CreateProductBody.superRefine() callback` (L172-L174) - Function
  - `src.modules.products.model.zodProductReplaceSchema` (L179-L181) - Class
  - `src.modules.products.model.zodProductReplaceSchema.ReplaceProductByIdBody.superRefine() callback` (L179-L181) - Function
  - `src.modules.products.model.zodProductUpdateSchema` (L186-L188) - Class
  - `src.modules.products.model.zodProductUpdateSchema.UpdateProductByIdBody.superRefine() callback` (L186-L188) - Function
- `src/modules/products/services/crud.ts`
  - `src.modules.products.services.crud.sanitizeStringArray` (L43-L46) - Class
  - `src.modules.products.services.crud.sanitizeStringArray.values.map() callback` (L45-L45) - Function
  - `src.modules.products.services.crud.insertProduct` (L146-L177) - Class
  - `src.modules.products.services.crud.insertProduct.then() callback` (L170-L176) - Function
  - `src.modules.products.services.crud.insertProduct.then() callback.then() callback` (L176-L176) - Function
  - `src.modules.products.services.crud.ProductUpdateOutcome` (L251-L260) - Interface
  - `src.modules.products.services.crud.DateChange` (L280-L283) - Interface
  - `src.modules.products.services.crud.applyUpdate` (L351-L446) - Class
  - `src.modules.products.services.crud.then() callback` (L418-L443) - Function
  - `src.modules.products.services.crud.then() callback.then() callback` (L425-L431) - Function
  - `src.modules.products.services.crud.applyUpdate.then() callback.then() callback` (L443-L443) - Function
  - `src.modules.products.services.crud.applyUpdate.then() callback` (L445-L445) - Function
- `src/modules/products/services/translated-write.ts`
  - `src.modules.products.services.translated-write.create.product.withTransaction() callback` (L94-L111) - Function
  - `src.modules.products.services.translated-write.create.product` (L94-L112) - Class
  - `src.modules.products.services.translated-write.create.product.withTransaction() callback.then() callback` (L103-L110) - Function
  - `src.modules.products.services.translated-write.create.product.withTransaction() callback.then() callback.then() callback` (L110-L110) - Function
  - `src.modules.products.services.translated-write.updateById.result.withTransaction() callback` (L143-L158) - Function
  - `src.modules.products.services.translated-write.updateById.result` (L143-L159) - Class
  - `src.modules.products.services.translated-write.updateById.result.withTransaction() callback.then() callback` (L148-L157) - Function
  - `src.modules.products.services.translated-write.updateById.result.withTransaction() callback.then() callback.then() callback` (L156-L156) - Function
- `src/modules/users/services/reaper.ts`
  - `src.modules.users.services.reaper.minimiseInactiveBefore` (L69-L84) - Class
  - `src.modules.users.services.reaper.minimiseInactiveBefore.then() callback` (L72-L84) - Function
  - `src.modules.users.services.reaper.minimiseInactiveBefore.then() callback.catch() callback` (L75-L82) - Function
- `src/modules/users/services/update.ts`
  - `src.modules.users.services.update.update` (L39-L91) - Class
  - `src.modules.users.services.update.update.then() callback` (L85-L89) - Function
  - `src.modules.users.services.update.rectifiedFields` (L103-L128) - Class
  - `src.modules.users.services.update.rectifiedFields.filter() callback` (L126-L126) - Function
  - `src.modules.users.services.update.announcing` (L138-L153) - Class
  - `src.modules.users.services.update.announcing.<function>` (L145-L153) - Function
  - `src.modules.users.services.update.announcing.<function>.then() callback` (L146-L152) - Function

### Persistence Serialization & Money-Field Infrastructure
The read-shape infrastructure that every module model wires into its schema via applySerialization. It owns: (a) money-field.ts—the Decimal128-at-rest / decimal-text-on-read contract (moneyPath, moneyPathsOf, stringifyDecimals); (b) serialize.ts—applySerialization which builds the toJSON transform (strip _id/__v, stringify decimals, pad money to currency places, textify dates and ObjectIds, carry the edit-revision for ETag) and returns the same transform for the lean/aggregate path; and (c) the per-module model files (audit-logs, cart, notes, etc.) that call applySerialization and export their apply*Transform. The cart repository's upsertLine/pushNewLine/resolveAddMiss are included here because they are the write-then-read pattern that exercises the serialization contract end-to-end. This sub-component is the single source of truth for wire shape: flow runners assert against the exact text that transform produces.

**Related Classes/Methods**:

- `src.infrastructure.persistence.serialize.applySerialization`:101-153
- `src.infrastructure.persistence.money-field.moneyPathsOf`:181-189
- `src.infrastructure.persistence.serialize.applySerialization.transform`:140-149
- `src.modules.cart.repository.upsertLine`:203-281
- `src.modules.audit-logs.model.applyAuditLogTransform`:231-238

**Source Files:**

- `src/infrastructure/persistence/money-field.ts`
  - `src.infrastructure.persistence.money-field.moneyPathsOf` (L181-L189) - Class
  - `src.infrastructure.persistence.money-field.moneyPathsOf.schema.eachPath() callback` (L183-L187) - Function
- `src/infrastructure/persistence/serialize.ts`
  - `src.infrastructure.persistence.serialize.SerializeOptions` (L25-L45) - Interface
  - `src.infrastructure.persistence.serialize.applySerialization` (L101-L153) - Class
  - `src.infrastructure.persistence.serialize.transform` (L107-L135) - Class
  - `src.infrastructure.persistence.serialize.applySerialization.transform.toString` (L111-L111) - Method
  - `src.infrastructure.persistence.serialize.applySerialization.transform` (L140-L149) - Method
- `src/modules/audit-logs/model.ts`
  - `src.modules.audit-logs.model.AuditLogDocument` (L60-L62) - Interface
  - `src.modules.audit-logs.model.applyAuditLogTransform` (L231-L238) - Class
  - `src.modules.audit-logs.model.applyAuditLogTransform.after` (L234-L237) - Method
- `src/modules/cart/repository.ts`
  - `src.modules.cart.repository.pushNewLine` (L68-L99) - Class
  - `src.modules.cart.repository.pushNewLine.then() callback` (L86-L86) - Function
  - `src.modules.cart.repository.pushNewLine.catch() callback` (L87-L98) - Function
  - `src.modules.cart.repository.pushNewLine.catch() callback.then() callback` (L92-L97) - Function
  - `src.modules.cart.repository.unchangedOrPushed` (L107-L119) - Class
  - `src.modules.cart.repository.unchangedOrPushed.then() callback` (L115-L118) - Function
  - `src.modules.cart.repository.unchangedOrMissing` (L129-L141) - Class
  - `src.modules.cart.repository.unchangedOrMissing.then() callback` (L137-L141) - Function
  - `src.modules.cart.repository.resolveAddMiss` (L155-L182) - Class
  - `src.modules.cart.repository.resolveAddMiss.then() callback` (L164-L182) - Function
  - `src.modules.cart.repository.upsertLine` (L203-L281) - Class
  - `src.modules.cart.repository.upsertLine.then() callback` (L263-L274) - Function
  - `src.modules.cart.repository.upsertLine.then() callback.then() callback` (L271-L272) - Function
  - `src.modules.cart.repository.upsertLine.catch() callback` (L276-L279) - Function
- `src/modules/notes/model.ts`
  - `src.modules.notes.model.NoteDocument` (L21-L32) - Interface
  - `src.modules.notes.model.applyNoteTransform` (L73-L78) - Class
  - `src.modules.notes.model.applyNoteTransform.after` (L75-L77) - Method
- `src/modules/orders/model.ts`
  - `src.modules.orders.model.OrderDocumentItem` (L73-L97) - Interface
  - `src.modules.orders.model.OrderReference` (L100-L104) - Interface
  - `src.modules.orders.model.OrderDocument` (L113-L238) - Interface
  - `src.modules.orders.model.applyOrderLineProductTransform` (L323-L332) - Class
  - `src.modules.orders.model.applyOrderLineProductTransform.after` (L324-L331) - Method
  - `src.modules.orders.model.applyOrderTransform` (L674-L693) - Class
  - `src.modules.orders.model.applyOrderTransform.after` (L680-L692) - Method
  - `src.modules.orders.model.OrderNumberCounterDocument` (L706-L708) - Interface
  - `src.modules.orders.model.OrderEventDocument` (L730-L750) - Interface
  - `src.modules.orders.model.PurchaseHoldDocument` (L795-L821) - Interface
- `src/modules/payments/model.ts`
  - `src.modules.payments.model.RefundLine` (L35-L40) - Interface
  - `src.modules.payments.model.RefundRecord` (L47-L138) - Interface
  - `src.modules.payments.model.DisputeRecord` (L145-L166) - Interface
  - `src.modules.payments.model.RefundSettlement` (L172-L184) - Interface
  - `src.modules.payments.model.PaymentDocument` (L189-L250) - Interface
  - `src.modules.payments.model.applyPaymentTransform` (L479-L492) - Class
  - `src.modules.payments.model.applyPaymentTransform.after` (L481-L491) - Method
  - `src.modules.payments.model.applyPaymentTransform.after.serialized.refunds.map() callback` (L488-L489) - Function
- `src/modules/tasks/model.ts`
  - `src.modules.tasks.model.TaskNoteDocument` (L39-L43) - Interface
  - `src.modules.tasks.model.TaskDocument` (L49-L93) - Interface
  - `src.modules.tasks.model.taskSchema.routeSet.default` (L156-L156) - Method
  - `src.modules.tasks.model.applyTaskTransform` (L323-L338) - Class
  - `src.modules.tasks.model.applyTaskTransform.after` (L325-L337) - Method
  - `src.modules.tasks.model.applyTaskTransform.after.serialized.notes.map() callback` (L332-L336) - Function
- `src/modules/users/model.ts`
  - `src.modules.users.model.applyUserTransform` (L788-L803) - Class
  - `src.modules.users.model.applyUserTransform.after` (L799-L802) - Method
- `src/modules/users/two-factor-write.ts`
  - `src.modules.users.two-factor-write.modifiedFieldsOf` (L120-L124) - Class
  - `src.modules.users.two-factor-write.modifiedFieldsOf.ENTRY_FIELDS.filter() callback` (L123-L123) - Function
- `src/modules/webhooks/model.ts`
  - `src.modules.webhooks.model.WebhookSecretRingEntry` (L26-L30) - Interface
  - `src.modules.webhooks.model.WebhookSubscriptionDocument` (L33-L65) - Interface
  - `src.modules.webhooks.model.webhookSubscriptionSchema.eventTypes.validate.validator` (L101-L101) - Method
  - `src.modules.webhooks.model.applyWebhookSubscriptionTransform` (L168-L178) - Class
  - `src.modules.webhooks.model.applyWebhookSubscriptionTransform.after` (L170-L177) - Method
  - `src.modules.webhooks.model.applyWebhookSubscriptionTransform.after.map() callback` (L173-L173) - Function
  - `src.modules.webhooks.model.WebhookDeliveryDocument` (L199-L229) - Interface
- `src/modules/webhooks/secrets.ts`
  - `src.modules.webhooks.secrets.liveRingEntries` (L85-L95) - Class
  - `src.modules.webhooks.secrets.liveRingEntries.ring.filter() callback` (L91-L93) - Function
  - `src.modules.webhooks.secrets.retiringRingSecrets` (L104-L118) - Class
  - `src.modules.webhooks.secrets.retiringRingSecrets.map() callback` (L111-L117) - Function
  - `src.modules.webhooks.secrets.retiringRingSecrets.map() callback.retiresAt.ring.findIndex() callback` (L114-L114) - Function
  - `src.modules.webhooks.secrets.activeRingSecrets` (L129-L133) - Class
  - `src.modules.webhooks.secrets.activeRingSecrets.map() callback` (L133-L133) - Function
