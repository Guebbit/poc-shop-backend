---
tags:
  - 2brain
  - 2brain/arch
  - project/target-repo
type: architecture
component: Domain_Primitive_Vocabulary
---

```mermaid
graph LR
    Delivery_Fulfillment_Domain_Rules["Delivery Fulfillment Domain Rules"]
    Domain_Primitive_Vocabulary_Lifecycle_Time_["Domain Primitive Vocabulary (Lifecycle & Time)"]
    Fulfillment_Persistence_Scheduled_Sweeps["Fulfillment Persistence & Scheduled Sweeps"]
    Delivery_Fulfillment_Domain_Rules -- "Applies zone-aware calendar math and lifecycle guards to fulfillment grouping and status derivation" --> Domain_Primitive_Vocabulary_Lifecycle_Time_
    Delivery_Fulfillment_Domain_Rules -- "Orchestrates transactional persistence of fulfillment-order state via repository calls inside a MongoDB session" --> Fulfillment_Persistence_Scheduled_Sweeps
    Fulfillment_Persistence_Scheduled_Sweeps -- "Applies domain rules to compute state-transition patches before optimistic-concurrency writes" --> Delivery_Fulfillment_Domain_Rules
    Fulfillment_Persistence_Scheduled_Sweeps -- "Uses time-unit constants and zone-aware calendar boundaries for date-scoped queries and sweep scheduling" --> Domain_Primitive_Vocabulary_Lifecycle_Time_
```

## Details

The ownerless, module-agnostic value types and state machines that scenario seeds reference when constructing realistic rows. defineLifecycle provides the state-transition table, zonedStartOfDay and dayInZone give timezone-aware date boundaries for seed timestamps, and the fulfillment/preorder/rates/pii primitives encode cross-cutting business rules. Scenario seeds import these to ensure every row they write is a valid domain state, not just a row in a table. 18 leaf clusters, 310 symbols across 40 files.

### Delivery Fulfillment Domain Rules
The pure, database-free business rules that govern how an order's lines split into fulfillment orders, how a lost parcel reopens its lines, how a preorder's slipped date is judged, how shipping rates are priced against a basket, and how a shipment's destination address is field-level encrypted. Also includes the service-level action primitives (act, cancel-remainder) that apply these rules inside a transaction. Every function here is a pure transformation: in → out, no I/O, fully testable in isolation.

**Related Classes/Methods**:

- `src.modules.delivery.domain.fulfillment.groupOrderLines`:171-226
- `src.modules.delivery.pii.encryptDestination`:45-51

**Source Files:**

- `src/modules/delivery/domain/fulfillment.ts`
  - `src.modules.delivery.domain.fulfillment.remainingOf` (L82-L83) - Class
  - `src.modules.delivery.domain.fulfillment.remainingOf.lines.reduce() callback` (L83-L83) - Function
  - `src.modules.delivery.domain.fulfillment.kindOf` (L89-L90) - Class
  - `src.modules.delivery.domain.fulfillment.kindOf.lines.some() callback` (L90-L90) - Function
  - `src.modules.delivery.domain.fulfillment.promisedAt` (L146-L147) - Class
  - `src.modules.delivery.domain.fulfillment.promisedAt.group.map() callback` (L147-L147) - Function
  - `src.modules.delivery.domain.fulfillment.groupOrderLines` (L171-L226) - Class
  - `src.modules.delivery.domain.fulfillment.groupOrderLines.openGroup.lines.group.map() callback` (L198-L198) - Function
  - `src.modules.delivery.domain.fulfillment.groupOrderLines.drafts` (L203-L223) - Class
  - `src.modules.delivery.domain.fulfillment.groupOrderLines.drafts.toSorted() callback` (L207-L207) - Function
  - `src.modules.delivery.domain.fulfillment.groupOrderLines.drafts.map() callback.lines.group.map() callback` (L209-L209) - Function
  - `src.modules.delivery.domain.fulfillment.groupOrderLines.drafts.map() callback.lines.lines.map() callback` (L215-L215) - Function
  - `src.modules.delivery.domain.fulfillment.groupOrderLines.drafts.map() callback` (L225-L225) - Function
  - `src.modules.delivery.domain.fulfillment.statusOfLines` (L235-L252) - Class
  - `src.modules.delivery.domain.fulfillment.statusOfLines.lines.some() callback` (L249-L249) - Function
  - `src.modules.delivery.domain.fulfillment.checkShipLines.left` (L279-L279) - Class
  - `src.modules.delivery.domain.fulfillment.checkShipLines.left.lines.map() callback` (L279-L279) - Function
  - `src.modules.delivery.domain.fulfillment.withShipped` (L321-L330) - Class
  - `src.modules.delivery.domain.fulfillment.withShipped.lines.map() callback` (L326-L329) - Function
  - `src.modules.delivery.domain.fulfillment.withRemainderCanceled` (L336-L340) - Class
  - `src.modules.delivery.domain.fulfillment.withRemainderCanceled.lines.map() callback` (L337-L340) - Function
  - `src.modules.delivery.domain.fulfillment.remainderLines` (L346-L349) - Class
  - `src.modules.delivery.domain.fulfillment.remainderLines.lines.filter() callback` (L348-L348) - Function
  - `src.modules.delivery.domain.fulfillment.remainderLines.map() callback` (L349-L349) - Function
  - `src.modules.delivery.domain.fulfillment.summarize.units` (L386-L387) - Class
  - `src.modules.delivery.domain.fulfillment.summarize.units.group.reduce() callback` (L387-L387) - Function
- `src/modules/delivery/domain/lost.ts`
  - `src.modules.delivery.domain.lost.withLoss` (L87-L101) - Class
  - `src.modules.delivery.domain.lost.withLoss.lines.map() callback` (L95-L99) - Function
  - `src.modules.delivery.domain.lost.withLoss.filter() callback` (L100-L100) - Function
  - `src.modules.delivery.domain.lost.withRestoration.updated` (L164-L173) - Class
  - `src.modules.delivery.domain.lost.withRestoration.updated.lines.map() callback` (L164-L173) - Function
- `src/modules/delivery/domain/preorder.ts`
  - `src.modules.delivery.domain.preorder.expectedDateOf` (L68-L79) - Class
  - `src.modules.delivery.domain.preorder.expectedDateOf.dates` (L72-L74) - Class
  - `src.modules.delivery.domain.preorder.expectedDateOf.dates.lines.filter() callback` (L73-L73) - Function
  - `src.modules.delivery.domain.preorder.expectedDateOf.dates.map() callback` (L74-L74) - Function
- `src/modules/delivery/domain/rates.ts`
  - `src.modules.delivery.domain.rates.findShippingMethod` (L51-L52) - Class
  - `src.modules.delivery.domain.rates.findShippingMethod.SHIPPING_METHODS.find() callback` (L52-L52) - Function
- `src/modules/delivery/pii.ts`
  - `src.modules.delivery.pii.encryptDestination` (L45-L51) - Class
  - `src.modules.delivery.pii.encryptDestination.mapDestination() callback` (L49-L50) - Function
- `src/modules/delivery/repository.ts`
  - `src.modules.delivery.repository.BoardFilters` (L46-L57) - Interface
  - `src.modules.delivery.repository.ProductSummaryRow` (L60-L70) - Interface
  - `src.modules.delivery.repository.boardWhere.orderId.$in.filters.orderIds.map() callback` (L145-L145) - Function
  - `src.modules.delivery.repository.fulfillmentOrderRepository.findByOrderId` (L221-L226) - Method
  - `src.modules.delivery.repository.fulfillmentOrderRepository.claim` (L293-L306) - Method
  - `src.modules.delivery.repository.LossRecord` (L493-L500) - Interface
  - `src.modules.delivery.repository.shipmentRepository.findByOrderId` (L544-L549) - Method
  - `src.modules.delivery.repository.shipmentRepository.findInSession` (L580-L580) - Method
- `src/modules/delivery/services/act.ts`
  - `src.modules.delivery.services.act.ActRefusal` (L27-L38) - Class
  - `src.modules.delivery.services.act.ActRefusal.constructor` (L34-L37) - Constructor
  - `src.modules.delivery.services.act.ActRefusal.constructor.reject.errors.map() callback` (L35-L35) - Function
  - `src.modules.delivery.services.act.runActOrThrow` (L91-L95) - Class
  - `src.modules.delivery.services.act.runActOrThrow.then() callback` (L92-L95) - Function
- `src/modules/delivery/services/cancel-remainder.ts`
  - `src.modules.delivery.services.cancel-remainder.cancelRemainder.otherLive` (L96-L99) - Class
  - `src.modules.delivery.services.cancel-remainder.cancelRemainder.otherLive.others.some() callback` (L97-L98) - Function
  - `src.modules.delivery.services.cancel-remainder.cancelAllForOrder` (L135-L156) - Class
  - `src.modules.delivery.services.cancel-remainder.cancelAllForOrder.runAct() callback` (L136-L156) - Function
  - `src.modules.delivery.services.cancel-remainder.cancelAllForOrder.then() callback` (L156-L156) - Function
- `src/modules/delivery/services/cut.ts`
  - `src.modules.delivery.services.cut.CutInput` (L21-L36) - Interface
  - `src.modules.delivery.services.cut.Cut` (L39-L42) - Interface
  - `src.modules.delivery.services.cut.destinationFor` (L51-L61) - Class
  - `src.modules.delivery.services.cut.destinationFor.then() callback` (L57-L60) - Function
  - `src.modules.delivery.services.cut.writeShipment.lines.lines.map() callback` (L89-L93) - Function
  - `src.modules.delivery.services.cut.writeShipment.lines.lines.map() callback.title.before.lines.find() callback` (L92-L92) - Function
  - `src.modules.delivery.services.cut.cutShipment` (L111-L148) - Class
  - `src.modules.delivery.services.cut.cutShipment.then() callback` (L128-L147) - Function
  - `src.modules.delivery.services.cut.cutShipment.then() callback.then() callback` (L134-L145) - Function
  - `src.modules.delivery.services.cut.then() callback.then() callback.then() callback` (L137-L138) - Function
  - `src.modules.delivery.services.cut.cutShipment.then() callback.then() callback.then() callback` (L140-L144) - Function
  - `src.modules.delivery.services.cut.cutShipment.then() callback.then() callback.then() callback.then() callback` (L144-L144) - Function
- `src/modules/delivery/services/ensure.ts`
  - `src.modules.delivery.services.ensure.ensureFulfillmentOrders` (L55-L86) - Class
  - `src.modules.delivery.services.ensure.ensureFulfillmentOrders.then() callback` (L56-L86) - Function
  - `src.modules.delivery.services.ensure.ensureFulfillmentOrders.then() callback.then() callback` (L59-L85) - Function
  - `src.modules.delivery.services.ensure.ensureFulfillmentOrders.then() callback.then() callback.withTransaction() callback` (L63-L80) - Function
  - `src.modules.delivery.services.ensure.ensureFulfillmentOrders.then() callback.then() callback.catch() callback` (L80-L84) - Function
- `src/modules/delivery/services/found.ts`
  - `src.modules.delivery.services.found.restorableIds` (L61-L77) - Class
  - `src.modules.delivery.services.found.restorableIds.then() callback` (L70-L75) - Function
  - `src.modules.delivery.services.found.restorableIds.then() callback.lost.filter() callback` (L73-L73) - Function
  - `src.modules.delivery.services.found.restorableIds.then() callback.map() callback` (L74-L74) - Function
  - `src.modules.delivery.services.found.closeOwed` (L108-L129) - Class
  - `src.modules.delivery.services.found.closeOwed.orders.filter() callback` (L113-L113) - Function
  - `src.modules.delivery.services.found.restoreLostShipment` (L141-L182) - Class
  - `src.modules.delivery.services.found.restoreLostShipment.facts.lines.flatMap() callback` (L172-L178) - Function
- `src/modules/delivery/services/lost.ts`
  - `src.modules.delivery.services.lost.lostAct` (L66-L153) - Class
  - `src.modules.delivery.services.lost.lostAct.owed.taken.filter() callback` (L103-L103) - Function
  - `src.modules.delivery.services.lost.lostAct.owed.map() callback` (L104-L104) - Function
  - `src.modules.delivery.services.lost.lostAct.titleOf` (L123-L124) - Method
  - `src.modules.delivery.services.lost.lostAct.titleOf.shipment.lines.find() callback` (L124-L124) - Function
  - `src.modules.delivery.services.lost.lostAct.owed.owed.map() callback` (L143-L146) - Function
  - `src.modules.delivery.services.lost.lostAct.owed.owed.map() callback.title.shipment.lines.find() callback` (L144-L144) - Function
- `src/modules/delivery/services/override-sync.ts`
  - `src.modules.delivery.services.override-sync.shipRemainder` (L31-L49) - Class
  - `src.modules.delivery.services.override-sync.shipRemainder.then() callback` (L49-L49) - Function
  - `src.modules.delivery.services.override-sync.syncWithOverride` (L77-L87) - Class
  - `src.modules.delivery.services.override-sync.syncWithOverride.runActOrThrow() callback` (L80-L86) - Function
- `src/modules/delivery/services/owed.ts`
  - `src.modules.delivery.services.owed.Owed` (L21-L24) - Interface
  - `src.modules.delivery.services.owed.OwedOrigin` (L27-L33) - Interface
  - `src.modules.delivery.services.owed.promiseFor` (L40-L50) - Class
  - `src.modules.delivery.services.owed.promiseFor.owed.map() callback` (L41-L41) - Function
  - `src.modules.delivery.services.owed.promiseFor.then() callback` (L41-L49) - Function
  - `src.modules.delivery.services.owed.promiseFor.then() callback.owed.map() callback` (L44-L45) - Function
  - `src.modules.delivery.services.owed.promiseFor.then() callback.owed.map() callback.products.find() callback` (L45-L45) - Function
  - `src.modules.delivery.services.owed.createOwedFulfillmentOrder.lines.owed.map() callback` (L72-L78) - Function
  - `src.modules.delivery.services.owed.lines` (L72-L78) - Class
  - `src.modules.delivery.services.owed.createOwedFulfillmentOrder.number.siblings.map() callback` (L82-L82) - Function
- `src/modules/delivery/services/progress.ts`
  - `src.modules.delivery.services.progress.ProgressReport` (L19-L25) - Interface
  - `src.modules.delivery.services.progress.reportProgress` (L35-L52) - Class
  - `src.modules.delivery.services.progress.reportProgress.then() callback` (L37-L51) - Function
  - `src.modules.delivery.services.progress.reportProgress.then() callback.then() callback` (L38-L51) - Function
  - `src.modules.delivery.services.progress.reportProgress.then() callback.then() callback.then() callback` (L42-L50) - Function
- `src/modules/delivery/services/read.ts`
  - `src.modules.delivery.services.read.listShipmentsForOrder` (L69-L93) - Class
  - `src.modules.delivery.services.read.listShipmentsForOrder.then() callback` (L73-L93) - Function
  - `src.modules.delivery.services.read.listShipmentsForOrder.then() callback.then() callback` (L78-L91) - Function
  - `src.modules.delivery.services.read.listShipmentsForOrder.then() callback.then() callback.then() callback` (L80-L90) - Function
  - `src.modules.delivery.services.read.listShipmentsForOrder.then() callback.then() callback.then() callback.shipments.map() callback` (L82-L88) - Function
  - `src.modules.delivery.services.read.shippedQuantities` (L162-L171) - Class
  - `src.modules.delivery.services.read.shippedQuantities.then() callback` (L163-L171) - Function
  - `src.modules.delivery.services.read.shippedQuantities.then() callback.filter() callback` (L169-L169) - Function
  - `src.modules.delivery.services.read.shippedQuantities.then() callback.map() callback` (L170-L170) - Function
  - `src.modules.delivery.services.read.remainderOptions.then() callback.live` (L191-L191) - Class
  - `src.modules.delivery.services.read.remainderOptions.then() callback.live.all.filter() callback` (L191-L191) - Function
  - `src.modules.delivery.services.read.remainderOptions.then() callback.live.map() callback` (L194-L204) - Function
  - `src.modules.delivery.services.read.remainderOptions.then() callback.live.map() callback.lines.fulfillmentOrder.lines.filter() callback` (L198-L198) - Function
  - `src.modules.delivery.services.read.remainderOptions.then() callback.live.map() callback.lines.map() callback` (L199-L203) - Function
- `src/modules/delivery/services/release-allocated.ts`
  - `src.modules.delivery.services.release-allocated.waitingOn` (L25-L28) - Class
  - `src.modules.delivery.services.release-allocated.waitingOn.fulfillmentOrder.lines.filter() callback` (L27-L27) - Function
  - `src.modules.delivery.services.release-allocated.waitingOn.reduce() callback` (L28-L28) - Function
  - `src.modules.delivery.services.release-allocated.heldFor` (L36-L52) - Class
  - `src.modules.delivery.services.release-allocated.heldFor.then() callback` (L39-L51) - Function
  - `src.modules.delivery.services.release-allocated.heldFor.then() callback.all.filter() callback` (L42-L45) - Function
  - `src.modules.delivery.services.release-allocated.heldFor.then() callback.toSorted() callback` (L48-L50) - Function
  - `src.modules.delivery.services.release-allocated.releaseAllocated` (L64-L82) - Class
  - `src.modules.delivery.services.release-allocated.releaseAllocated.then() callback` (L72-L82) - Function
  - `src.modules.delivery.services.release-allocated.releaseAllocated.then() callback.total` (L73-L73) - Class
  - `src.modules.delivery.services.release-allocated.releaseAllocated.then() callback.total.held.reduce() callback` (L73-L73) - Function
- `src/modules/delivery/services/reship.ts`
  - `src.modules.delivery.services.reship.reopenForReplacement` (L67-L112) - Class
  - `src.modules.delivery.services.reship.reopenForReplacement.titleOf` (L98-L100) - Method
  - `src.modules.delivery.services.reship.reopenForReplacement.titleOf.find() callback` (L99-L99) - Function
  - `src.modules.delivery.services.reship.reopenForReplacement.titleOf.orders.flatMap() callback` (L99-L99) - Function
- `src/modules/delivery/services/split.ts`
  - `src.modules.delivery.services.split.Split` (L30-L35) - Interface
  - `src.modules.delivery.services.split.splitAct.released.number.siblings.map() callback` (L135-L135) - Function
  - `src.modules.delivery.services.split.splitForAllocation` (L169-L181) - Class
  - `src.modules.delivery.services.split.splitForAllocation.then() callback` (L173-L181) - Function
  - `src.modules.delivery.services.split.splitForAllocation.then() callback.then() callback` (L176-L180) - Function
  - `src.modules.delivery.services.split.splitForAllocation.then() callback.then() callback.runActOrThrow() callback` (L179-L179) - Function

### Domain Primitive Vocabulary (Lifecycle & Time)
The ownerless, module-agnostic value types that every other component in the subsystem imports. defineLifecycle builds a validated state-transition table (initial status, named events with from/to/actors) and exposes a uniform query API (allows, eventsFrom, reachableFrom, canTransition) used by every status guard in the delivery module. zonedStartOfDay and dayInZone provide DST-safe, timezone-aware calendar boundaries so that seed timestamps, slip comparisons, and daily sweeps all agree on 'what day is it in the shop's zone?' Supporting type definitions (accounting, quantities, status-projection) round out the vocabulary. This group has zero dependencies on any module — it is the foundation layer.

**Related Classes/Methods**:

- `src.domain-primitives.lifecycle.defineLifecycle`:65-114
- `src.domain-primitives.time.zonedStartOfDay`:144-166
- `src.domain-primitives.lifecycle.Lifecycle`:36-55

**Source Files:**

- `src/domain-primitives/lifecycle.ts`
  - `src.domain-primitives.lifecycle.LifecycleEvent` (L14-L21) - Interface
  - `src.domain-primitives.lifecycle.LifecycleTable` (L24-L33) - Interface
  - `src.domain-primitives.lifecycle.Lifecycle` (L36-L55) - Interface
  - `src.domain-primitives.lifecycle.defineLifecycle` (L65-L114) - Class
  - `src.domain-primitives.lifecycle.eventsFrom` (L99-L100) - Class
  - `src.domain-primitives.lifecycle.defineLifecycle.eventsFrom.names.filter() callback` (L100-L100) - Function
  - `src.domain-primitives.lifecycle.defineLifecycle.fromOf` (L105-L105) - Method
  - `src.domain-primitives.lifecycle.defineLifecycle.toOf` (L106-L106) - Method
  - `src.domain-primitives.lifecycle.defineLifecycle.reachableFrom` (L108-L110) - Method
  - `src.domain-primitives.lifecycle.defineLifecycle.reachableFrom.map() callback` (L109-L109) - Function
  - `src.domain-primitives.lifecycle.defineLifecycle.canTransition` (L111-L112) - Method
  - `src.domain-primitives.lifecycle.defineLifecycle.canTransition.some() callback` (L112-L112) - Function
- `src/domain-primitives/time.ts`
  - `src.domain-primitives.time.dayInZone.field` (L80-L81) - Class
  - `src.domain-primitives.time.dayInZone.field.parts.find() callback` (L81-L81) - Function
  - `src.domain-primitives.time.zonedStartOfDay` (L144-L166) - Class
  - `src.domain-primitives.time.zonedStartOfDay.toSorted() callback` (L163-L163) - Function
  - `src.domain-primitives.time.zonedStartOfDay.find() callback` (L164-L164) - Function
- `src/modules/delivery/repository.ts`
  - `src.modules.delivery.repository.shipmentRepository` (L503-L708) - Class
  - `src.modules.delivery.repository.shipmentRepository.findByOrderIds` (L557-L561) - Method
  - `src.modules.delivery.repository.shipmentRepository.findByOrderIds.orderId.$in.orderIds.map() callback` (L559-L559) - Function
  - `src.modules.delivery.repository.shipmentRepository.findByFulfillmentOrderIds` (L568-L573) - Method
  - `src.modules.delivery.repository.shipmentRepository.findByFulfillmentOrderIds.fulfillmentOrderId.$in.fulfillmentOrderIds.map() callback` (L571-L571) - Function
  - `src.modules.delivery.repository.shipmentRepository.nextNumber` (L588-L593) - Method
  - `src.modules.delivery.repository.shipmentRepository.nextNumber.then() callback` (L593-L593) - Function
  - `src.modules.delivery.repository.shipmentRepository.markDelivered` (L606-L616) - Method
  - `src.modules.delivery.repository.shipmentRepository.markLost` (L625-L640) - Method
  - `src.modules.delivery.repository.shipmentRepository.markFound` (L649-L659) - Method
  - `src.modules.delivery.repository.shipmentRepository.scrubLostNotesBefore` (L668-L676) - Method
  - `src.modules.delivery.repository.shipmentRepository.scrubLostNotesBefore.then() callback` (L676-L676) - Function
  - `src.modules.delivery.repository.shipmentRepository.setTrackingCode` (L684-L691) - Method
  - `src.modules.delivery.repository.shipmentRepository.unsetDestinations` (L699-L707) - Method
  - `src.modules.delivery.repository.shipmentRepository.unsetDestinations.then() callback` (L707-L707) - Function
- `src/modules/returns/domain/accounting.ts`
  - `src.modules.returns.domain.accounting.AccountedReturn` (L16-L30) - Interface
  - `src.modules.returns.domain.accounting.OrderAccounts` (L33-L38) - Interface
  - `src.modules.returns.domain.accounting.accountsOf.settled` (L64-L64) - Class
  - `src.modules.returns.domain.accounting.accountsOf.settled.returns.filter() callback` (L64-L64) - Function
  - `src.modules.returns.domain.accounting.accountsOf.accountedFor.settled.flatMap() callback` (L70-L70) - Function
- `src/modules/returns/domain/quantities.ts`
  - `src.modules.returns.domain.quantities.wireLines` (L24-L27) - Class
  - `src.modules.returns.domain.quantities.wireLines.lines.map() callback` (L27-L27) - Function
  - `src.modules.returns.domain.quantities.takesLastUnit` (L122-L131) - Class
  - `src.modules.returns.domain.quantities.takesLastUnit.every() callback` (L129-L129) - Function
- `src/modules/returns/domain/status-projection.ts`
  - `src.modules.returns.domain.status-projection.ProjectedReturn` (L13-L20) - Interface
  - `src.modules.returns.domain.status-projection.projectReturnStatus.holding` (L47-L53) - Class
  - `src.modules.returns.domain.status-projection.projectReturnStatus.holding.returns.filter() callback` (L48-L52) - Function
  - `src.modules.returns.domain.status-projection.holding.some() callback` (L55-L55) - Function
  - `src.modules.returns.domain.status-projection.projectReturnStatus.holding.some() callback` (L56-L56) - Function
  - `src.modules.returns.domain.status-projection.projectReturnStatus.back` (L58-L58) - Class
  - `src.modules.returns.domain.status-projection.projectReturnStatus.back.holding.flatMap() callback` (L58-L58) - Function
- `src/modules/returns/repository.ts`
  - `src.modules.returns.repository.returnRepository` (L47-L211) - Class
  - `src.modules.returns.repository.returnRepository.claimStatus` (L98-L102) - Method
  - `src.modules.returns.repository.returnRepository.claimProof` (L114-L121) - Method
  - `src.modules.returns.repository.returnRepository.findByOrderId` (L127-L132) - Method
  - `src.modules.returns.repository.returnRepository.lockOrder` (L141-L149) - Method
  - `src.modules.returns.repository.returnRepository.lockOrder.then() callback` (L149-L149) - Function
  - `src.modules.returns.repository.returnRepository.sumReceived` (L159-L176) - Method
  - `src.modules.returns.repository.returnRepository.findByOrderIds` (L182-L186) - Method
  - `src.modules.returns.repository.returnRepository.findByOrderIds.orderId.$in.orderIds.map() callback` (L184-L184) - Function
  - `src.modules.returns.repository.returnRepository.scrubFreeTextBefore` (L199-L210) - Method
  - `src.modules.returns.repository.returnRepository.scrubFreeTextBefore.then() callback` (L210-L210) - Function
- `src/modules/returns/services/cancel-remainder.ts`
  - `src.modules.returns.services.cancel-remainder.cancelUnderLock` (L129-L193) - Class
  - `src.modules.returns.services.cancel-remainder.cancelUnderLock.withTransaction() callback` (L137-L193) - Function
  - `src.modules.returns.services.cancel-remainder.cancelUnderLock.withTransaction() callback.canceled.lines.map() callback` (L157-L157) - Function
- `src/modules/returns/services/cancel.ts`
  - `src.modules.returns.services.cancel.notCancelable` (L38-L49) - Class
  - `src.modules.returns.services.cancel.notCancelable.then() callback` (L39-L49) - Function
  - `src.modules.returns.services.cancel.cancelReturn` (L60-L116) - Class
  - `src.modules.returns.services.cancel.cancelReturn.withTransaction() callback` (L65-L102) - Function
  - `src.modules.returns.services.cancel.cancelReturn.withTransaction() callback.then() callback` (L88-L101) - Function
  - `src.modules.returns.services.cancel.cancelReturn.withTransaction() callback.then() callback.then() callback` (L100-L100) - Function
  - `src.modules.returns.services.cancel.cancelReturn.then() callback` (L103-L116) - Function
  - `src.modules.returns.services.cancel.cancelReturn.then() callback.then() callback` (L113-L114) - Function
- `src/modules/returns/services/close.ts`
  - `src.modules.returns.services.close.claimClosed` (L43-L78) - Class
  - `src.modules.returns.services.close.claimClosed.then() callback` (L56-L77) - Function
  - `src.modules.returns.services.close.claimClosed.then() callback.then() callback` (L76-L76) - Function
  - `src.modules.returns.services.close.closeReturn` (L92-L99) - Class
  - `src.modules.returns.services.close.closeReturn.announceInTransaction() callback` (L93-L93) - Function
  - `src.modules.returns.services.close.closeReturn.then() callback` (L94-L98) - Function
  - `src.modules.returns.services.close.closeReturn.then() callback.then() callback` (L97-L97) - Function
- `src/modules/returns/services/create.ts`
  - `src.modules.returns.services.create.alreadyReturned` (L82-L87) - Class
  - `src.modules.returns.services.create.alreadyReturned.then() callback` (L85-L86) - Function
  - `src.modules.returns.services.create.alreadyReturned.then() callback.flatMap() callback` (L86-L86) - Function
  - `src.modules.returns.services.create.writeReturn` (L133-L187) - Class
  - `src.modules.returns.services.create.writeReturn.lines.lines.map() callback` (L154-L163) - Function
  - `src.modules.returns.services.create.writeReturn.then() callback.then() callback` (L186-L186) - Function
- `src/modules/returns/services/options.ts`
  - `src.modules.returns.services.options.getReturnOptions.then() callback.then() callback.back` (L151-L153) - Class
  - `src.modules.returns.services.options.getReturnOptions.then() callback.then() callback.back.flatMap() callback` (L153-L153) - Function
- `src/modules/returns/services/personal-data.ts`
  - `src.modules.returns.services.personal-data.toExportReturn.lines.returned.lines.map() callback` (L28-L32) - Function
  - `src.modules.returns.services.personal-data.collectPersonalData` (L41-L45) - Class
  - `src.modules.returns.services.personal-data.then() callback` (L44-L44) - Function
  - `src.modules.returns.services.personal-data.collectPersonalData.then() callback` (L45-L45) - Function
  - `src.modules.returns.services.personal-data.collectPersonalData.then() callback.returns.map() callback` (L45-L45) - Function
- `src/modules/returns/services/projection.ts`
  - `src.modules.returns.services.projection.syncReturnStatus.then() callback.canceled` (L31-L33) - Class
  - `src.modules.returns.services.projection.syncReturnStatus.then() callback.canceled.returns.filter() callback` (L32-L32) - Function
  - `src.modules.returns.services.projection.syncReturnStatus.then() callback.canceled.flatMap() callback` (L33-L33) - Function
- `src/modules/returns/services/proof.ts`
  - `src.modules.returns.services.proof.stampProof` (L101-L160) - Class
  - `src.modules.returns.services.proof.stampProof.withTransaction() callback` (L107-L160) - Function
- `src/modules/returns/services/receive.ts`
  - `src.modules.returns.services.receive.stampRestocked` (L130-L131) - Class
  - `src.modules.returns.services.receive.stampRestocked.restocked.map() callback` (L131-L131) - Function
  - `src.modules.returns.services.receive.restockedLines` (L139-L145) - Class
  - `src.modules.returns.services.receive.restockedLines.map() callback` (L144-L144) - Function
  - `src.modules.returns.services.receive.restockedLines.filter() callback` (L145-L145) - Function
  - `src.modules.returns.services.receive.claimAndRestock` (L234-L362) - Class
  - `src.modules.returns.services.receive.claimAndRestock.announceInTransaction() callback` (L351-L361) - Function
  - `src.modules.returns.services.receive.refundAndClose` (L379-L396) - Class
  - `src.modules.returns.services.receive.refundAndClose.finish` (L385-L386) - Class
  - `src.modules.returns.services.receive.refundAndClose.finish.then() callback` (L386-L386) - Function
  - `src.modules.returns.services.receive.refundAndClose.then() callback` (L395-L395) - Function
  - `src.modules.returns.services.receive.closeAfterProofRefund` (L409-L433) - Class
  - `src.modules.returns.services.receive.closeAfterProofRefund.then() callback` (L415-L432) - Function
  - `src.modules.returns.services.receive.closeAfterProofRefund.then() callback.then() callback` (L427-L431) - Function
  - `src.modules.returns.services.receive.closeAfterProofRefund.then() callback.then() callback.then() callback` (L431-L431) - Function
- `src/modules/returns/services/stats.ts`
  - `src.modules.returns.services.stats.ReturnedBucket` (L12-L16) - Interface
  - `src.modules.returns.services.stats.returnedBuckets` (L22-L34) - Class
  - `src.modules.returns.services.stats.returnedBuckets.then() callback` (L28-L33) - Function
  - `src.modules.returns.services.stats.returnedBuckets.then() callback.rows.map() callback` (L29-L33) - Function
  - `src.modules.returns.services.stats.returnedByProduct` (L40-L48) - Class
  - `src.modules.returns.services.stats.returnedByProduct.then() callback` (L48-L48) - Function
  - `src.modules.returns.services.stats.returnedByProduct.then() callback.rows.map() callback` (L48-L48) - Function
  - `src.modules.returns.services.stats.returnedSeries` (L55-L68) - Class
  - `src.modules.returns.services.stats.returnedSeries.then() callback` (L68-L68) - Function
  - `src.modules.returns.services.stats.returnedSeries.then() callback.rows.map() callback` (L68-L68) - Function
- `src/modules/returns/services/withdraw.ts`
  - `src.modules.returns.services.withdraw.cancelAndRecord` (L99-L122) - Class
  - `src.modules.returns.services.withdraw.cancelAndRecord.withTransaction() callback` (L105-L122) - Function

### Fulfillment Persistence & Scheduled Sweeps
The persistence boundary and the scheduled operations that act on persisted fulfillment-order state. The fulfillmentOrderRepository provides all read/write access (board search, date-passed queries, session-scoped reads, product summarization, hold-note scrubbing). The scheduled services — preorder-sweep (daily: notify buyers whose date will be missed), release-date-impact (recompute expected dates when a catalogue date moves), slip (detect and record a slip event), and digest (count awaiting-tracking for the delivery digest) — consume the domain rules from Group 1 and the primitives from Group 2 to perform their work inside transactions.

**Related Classes/Methods**:

- `src.modules.delivery.repository.fulfillmentOrderRepository`:173-490

**Source Files:**

- `src/modules/delivery/repository.ts`
  - `src.modules.delivery.repository.fulfillmentOrderRepository` (L173-L490) - Class
  - `src.modules.delivery.repository.fulfillmentOrderRepository.findByOrderIds` (L233-L237) - Method
  - `src.modules.delivery.repository.fulfillmentOrderRepository.findByOrderIds.orderId.$in.orderIds.map() callback` (L235-L235) - Function
  - `src.modules.delivery.repository.fulfillmentOrderRepository.findInSession` (L244-L245) - Method
  - `src.modules.delivery.repository.fulfillmentOrderRepository.insertIfAbsent` (L257-L281) - Method
  - `src.modules.delivery.repository.fulfillmentOrderRepository.insertIfAbsent.then() callback` (L281-L281) - Function
  - `src.modules.delivery.repository.fulfillmentOrderRepository.findWaitingForProduct` (L313-L322) - Method
  - `src.modules.delivery.repository.fulfillmentOrderRepository.findDatePassed` (L330-L337) - Method
  - `src.modules.delivery.repository.fulfillmentOrderRepository.searchBoard` (L347-L358) - Method
  - `src.modules.delivery.repository.fulfillmentOrderRepository.searchBoard.then() callback` (L357-L357) - Function
  - `src.modules.delivery.repository.fulfillmentOrderRepository.summarizeProducts` (L371-L468) - Method
  - `src.modules.delivery.repository.fulfillmentOrderRepository.summarizeProducts.then() callback` (L463-L466) - Function
  - `src.modules.delivery.repository.fulfillmentOrderRepository.summarizeProducts.then() callback.items.result.items.map() callback` (L464-L464) - Function
  - `src.modules.delivery.repository.fulfillmentOrderRepository.scrubHoldNotesBefore` (L481-L489) - Method
  - `src.modules.delivery.repository.fulfillmentOrderRepository.scrubHoldNotesBefore.then() callback` (L489-L489) - Function
- `src/modules/delivery/services/digest.ts`
  - `src.modules.delivery.services.digest.DeliveryDigest` (L22-L31) - Interface
  - `src.modules.delivery.services.digest.DeliveryDigestAllowance` (L34-L38) - Interface
  - `src.modules.delivery.services.digest.countAwaitingTracking` (L47-L63) - Class
  - `src.modules.delivery.services.digest.countAwaitingTracking.shipments.filter() callback` (L60-L61) - Function
  - `src.modules.delivery.services.digest.deliveryDigest` (L71-L97) - Class
  - `src.modules.delivery.services.digest.then() callback` (L78-L78) - Function
  - `src.modules.delivery.services.digest.deliveryDigest.holdReason.$in.filter() callback` (L82-L82) - Function
  - `src.modules.delivery.services.digest.deliveryDigest.then() callback` (L92-L97) - Function
- `src/modules/delivery/services/preorder-sweep.ts`
  - `src.modules.delivery.services.preorder-sweep.PreorderSweepResult` (L24-L27) - Interface
  - `src.modules.delivery.services.preorder-sweep.noticeOne` (L36-L50) - Class
  - `src.modules.delivery.services.preorder-sweep.noticeOne.runAct() callback` (L37-L50) - Function
  - `src.modules.delivery.services.preorder-sweep.noticeOne.then() callback` (L50-L50) - Function
- `src/modules/delivery/services/release-date-impact.ts`
  - `src.modules.delivery.services.release-date-impact.Judged` (L33-L36) - Interface
  - `src.modules.delivery.services.release-date-impact.verdictsFor` (L65-L89) - Class
  - `src.modules.delivery.services.release-date-impact.verdictsFor.then() callback` (L74-L88) - Function
  - `src.modules.delivery.services.release-date-impact.verdictsFor.then() callback.waiting.flatMap() callback` (L80-L87) - Function
  - `src.modules.delivery.services.release-date-impact.tally.notify.judged.filter() callback` (L98-L98) - Function
  - `src.modules.delivery.services.release-date-impact.tally.notify.map() callback` (L98-L98) - Function
  - `src.modules.delivery.services.release-date-impact.previewDateImpact` (L110-L125) - Class
  - `src.modules.delivery.services.release-date-impact.previewDateImpact.then() callback` (L115-L125) - Function
  - `src.modules.delivery.services.release-date-impact.then() callback.then() callback` (L123-L123) - Function
  - `src.modules.delivery.services.release-date-impact.previewDateImpact.then() callback.then() callback` (L124-L124) - Function
- `src/modules/delivery/services/slip.ts`
  - `src.modules.delivery.services.slip.expectedFrom` (L40-L50) - Class
  - `src.modules.delivery.services.slip.expectedFrom.fulfillmentOrder.lines.map() callback` (L42-L42) - Function
  - `src.modules.delivery.services.slip.expectedFrom.then() callback` (L43-L49) - Function
  - `src.modules.delivery.services.slip.expectedFrom.then() callback.expectedDateOfWaiting() callback` (L44-L49) - Function
  - `src.modules.delivery.services.slip.judgeOne` (L137-L148) - Class
  - `src.modules.delivery.services.slip.judgeOne.runAct() callback` (L138-L148) - Function
  - `src.modules.delivery.services.slip.judgeOne.then() callback` (L148-L148) - Function
