---
tags:
  - 2brain
  - 2brain/arch
  - project/target-repo
type: architecture
component: User_Seeding_Operational_Support
---

```mermaid
graph LR
    Task_Persistence_Lifecycle_Engine["Task Persistence & Lifecycle Engine"]
    Shop_Task_Domain_Frontend_Linking["Shop-Task Domain & Frontend Linking"]
    User_Seeding_Operational_Maintenance["User Seeding & Operational Maintenance"]
    Shop_Task_Domain_Frontend_Linking -- "Synchronous write-path delegation for system-task open/clear" --> Task_Persistence_Lifecycle_Engine
    User_Seeding_Operational_Maintenance -- "Runtime erase-hook dispatch via module registry (GDPR cascade)" --> Task_Persistence_Lifecycle_Engine
    User_Seeding_Operational_Maintenance -- "Runtime reencrypt-hook dispatch for PII key rotation" --> Shop_Task_Domain_Frontend_Linking
```

## Details

The user-account seeding (scenarios/users.ts — customerUsers, named personas with pinned IDs) and the operational scripts that maintain or repair seeded data in long-running environments. reapply-erasures.ts drains the audit sink to re-apply GDPR erasures; reencrypt.ts walks all PII-bearing collections and re-encrypts fields after a key rotation. frontend-link.ts fills the frontendUrl path for webhook callbacks. audit-changes.ts, openings.ts, delayed.ts, and notices.ts provide supporting data that the furnished and shop scenarios layer on top of the blank baseline. 13 leaf clusters, 177 symbols across 17 files.

### Task Persistence & Lifecycle Engine
The repository layer for the tasks module. It extends the shared createRepository factory with conditional status transitions (moveFrom, assign, unassign), single-claim sweeps for overdue and due-soon reminders (claimOverdue, claimDueSoon), system-task insertion with dedup (insertSystem, touchOpen, sawEvent), and the bulk GDPR-erasure writes (deleteOwned, deleteSystemAbout, detachSubject, forgetStaff). The overdue.ts and system.ts files provide the sweep logic and system-event bookkeeping, while workflow.ts orchestrates the status-transition state machine. This is the write-path backbone that every shop-task opener ultimately persists through.

**Related Classes/Methods**:

- `src.modules.tasks.repository.TaskRepository`:44-93
- `src.modules.tasks.repository.taskRepository.claimOverdue`:189-209
- `src.modules.tasks.repository.taskRepository.deleteOwned`:286-304
- `src.modules.tasks.repository.taskRepository.forgetStaff`:329-350

**Source Files:**

- `src/modules/tasks/repository.ts`
  - `src.modules.tasks.repository.TaskRepository` (L44-L93) - Interface
  - `src.modules.tasks.repository.NewSystemTask` (L96-L110) - Interface
  - `src.modules.tasks.repository.taskRepository` (L119-L351) - Class
  - `src.modules.tasks.repository.taskRepository.moveFrom` (L122-L138) - Method
  - `src.modules.tasks.repository.taskRepository.assign` (L140-L157) - Method
  - `src.modules.tasks.repository.taskRepository.assign.then() callback` (L148-L156) - Function
  - `src.modules.tasks.repository.taskRepository.unassign` (L159-L178) - Method
  - `src.modules.tasks.repository.taskRepository.unassign.then() callback` (L170-L177) - Function
  - `src.modules.tasks.repository.taskRepository.appendNote` (L180-L187) - Method
  - `src.modules.tasks.repository.taskRepository.claimOverdue` (L189-L209) - Method
  - `src.modules.tasks.repository.taskRepository.claimDueSoon` (L211-L234) - Method
  - `src.modules.tasks.repository.taskRepository.sawEvent` (L236-L240) - Method
  - `src.modules.tasks.repository.taskRepository.sawEvent.then() callback` (L240-L240) - Function
  - `src.modules.tasks.repository.taskRepository.insertSystem` (L242-L260) - Method
  - `src.modules.tasks.repository.taskRepository.touchOpen` (L262-L279) - Method
  - `src.modules.tasks.repository.taskRepository.touchOpen.then() callback` (L279-L279) - Function
  - `src.modules.tasks.repository.taskRepository.findOpenSystem` (L281-L282) - Method
  - `src.modules.tasks.repository.taskRepository.findOpenByKey` (L284-L284) - Method
  - `src.modules.tasks.repository.taskRepository.deleteOwned` (L286-L304) - Method
  - `src.modules.tasks.repository.deleteOwned.then() callback` (L298-L298) - Function
  - `src.modules.tasks.repository.taskRepository.deleteOwned.then() callback.rows.map() callback` (L298-L298) - Function
  - `src.modules.tasks.repository.taskRepository.deleteOwned.then() callback` (L299-L303) - Function
  - `src.modules.tasks.repository.taskRepository.deleteOwned.then() callback.then() callback` (L303-L303) - Function
  - `src.modules.tasks.repository.taskRepository.deleteSystemAbout` (L306-L317) - Method
  - `src.modules.tasks.repository.taskRepository.deleteSystemAbout.then() callback` (L317-L317) - Function
  - `src.modules.tasks.repository.taskRepository.detachSubject` (L319-L327) - Method
  - `src.modules.tasks.repository.taskRepository.detachSubject.then() callback` (L327-L327) - Function
  - `src.modules.tasks.repository.taskRepository.forgetStaff` (L329-L350) - Method
  - `src.modules.tasks.repository.forgetStaff.then() callback` (L337-L348) - Function
  - `src.modules.tasks.repository.taskRepository.forgetStaff.then() callback` (L350-L350) - Function
- `src/modules/tasks/services/overdue.ts`
  - `src.modules.tasks.services.overdue.remindOverdue` (L63-L64) - Class
  - `src.modules.tasks.services.overdue.remindOverdue.announceAll() callback` (L64-L64) - Function
  - `src.modules.tasks.services.overdue.remindDueSoon` (L74-L75) - Class
  - `src.modules.tasks.services.overdue.remindDueSoon.announceAll() callback` (L75-L75) - Function
- `src/modules/tasks/services/system.ts`
  - `src.modules.tasks.services.system.OpenSystemTaskOptions` (L29-L38) - Interface
  - `src.modules.tasks.services.system.closeSystemTask` (L50-L64) - Class
  - `src.modules.tasks.services.system.closeSystemTask.then() callback` (L58-L63) - Function
  - `src.modules.tasks.services.system.closeSystemTask.then() callback.then() callback` (L62-L62) - Function
  - `src.modules.tasks.services.system.clearOpenByKey` (L89-L96) - Class
  - `src.modules.tasks.services.system.clearOpenByKey.then() callback` (L96-L96) - Function
  - `src.modules.tasks.services.system.openSystemTask` (L107-L182) - Class
  - `src.modules.tasks.services.system.openSystemTask.touch` (L114-L114) - Class
  - `src.modules.tasks.services.system.openSystemTask.touch.then() callback` (L114-L114) - Function
  - `src.modules.tasks.services.system.openSystemTask.open` (L121-L171) - Class
  - `src.modules.tasks.services.system.open.announceInTransaction() callback` (L123-L147) - Function
  - `src.modules.tasks.services.system.openSystemTask.open.announceInTransaction() callback.then() callback` (L127-L146) - Function
  - `src.modules.tasks.services.system.openSystemTask.open.announceInTransaction() callback.then() callback.then() callback` (L146-L146) - Function
  - `src.modules.tasks.services.system.openSystemTask.open.announceInTransaction() callback` (L148-L152) - Function
  - `src.modules.tasks.services.system.openSystemTask.open.then() callback` (L154-L165) - Function
  - `src.modules.tasks.services.system.openSystemTask.open.catch() callback` (L168-L171) - Function
  - `src.modules.tasks.services.system.openSystemTask.seen.then() callback` (L174-L181) - Function
  - `src.modules.tasks.services.system.openSystemTask.seen.then() callback.then() callback` (L180-L180) - Function
  - `src.modules.tasks.services.system.clearMatching` (L191-L205) - Class
  - `src.modules.tasks.services.system.then() callback` (L195-L202) - Function
  - `src.modules.tasks.services.system.clearMatching.then() callback.open.map() callback` (L197-L200) - Function
  - `src.modules.tasks.services.system.clearMatching.then() callback.open.map() callback.then() callback` (L198-L200) - Function
  - `src.modules.tasks.services.system.clearMatching.then() callback` (L204-L204) - Function
  - `src.modules.tasks.services.system.clearSystemTasks.openKey.$in.kinds.map() callback` (L222-L222) - Function
  - `src.modules.tasks.services.system.guarded` (L231-L235) - Class
  - `src.modules.tasks.services.system.guarded.catch() callback` (L232-L235) - Function
  - `src.modules.tasks.services.system.systemTasks` (L241-L259) - Class
  - `src.modules.tasks.services.system.systemTasks.onExportFailed` (L243-L249) - Method
  - `src.modules.tasks.services.system.systemTasks.onExportFailed.guarded('account.export_failed') callback` (L244-L248) - Function
  - `src.modules.tasks.services.system.systemTasks.onExportReady` (L252-L258) - Method
  - `src.modules.tasks.services.system.systemTasks.onExportReady.guarded('account.export_ready') callback` (L253-L257) - Function
- `src/modules/tasks/services/workflow.ts`
  - `src.modules.tasks.services.workflow.DOORS.resolve.rule` (L53-L53) - Method
  - `src.modules.tasks.services.workflow.DOORS.markSpam.rule` (L54-L54) - Method
  - `src.modules.tasks.services.workflow.DOORS.reopen.rule` (L55-L55) - Method
  - `src.modules.tasks.services.workflow.superseded` (L135-L146) - Class
  - `src.modules.tasks.services.workflow.superseded.then() callback` (L138-L145) - Function
  - `src.modules.tasks.services.workflow.move` (L161-L200) - Class
  - `src.modules.tasks.services.workflow.move.then() callback` (L167-L200) - Function
  - `src.modules.tasks.services.workflow.move.then() callback.then() callback` (L179-L195) - Function
  - `src.modules.tasks.services.workflow.move.then() callback.then() callback.then() callback` (L194-L194) - Function
  - `src.modules.tasks.services.workflow.move.then() callback.catch() callback` (L196-L199) - Function
  - `src.modules.tasks.services.workflow.workflow` (L394-L402) - Class
  - `src.modules.tasks.services.workflow.workflow.resolve` (L395-L395) - Method
  - `src.modules.tasks.services.workflow.workflow.markSpam` (L396-L396) - Method
  - `src.modules.tasks.services.workflow.workflow.reopen` (L397-L397) - Method

### Shop-Task Domain & Frontend Linking
The domain logic that translates shop events (payment mismatches, fulfillment delays, dispute endings, legal deadlines) into ShopOpening value objects, plus the services that react to those events. The openings.ts file is pure data: each function takes an event payload and returns the kind, routeSet, link, subject, message, and dueAt that tasks will persist. audit-changes.ts tracks what changed for audit purposes. frontend-link.ts provides fillPath and frontendLink, the URL-template substitution and locale-aware origin assembly that every module uses to build links into the paired frontend for webhook callbacks, staff notifications, and email links. This layer sits between the event bus and the persistence engine.

**Related Classes/Methods**:

- `src.modules.shop-tasks.services.delayed.onFulfillmentOrderDelayed`:19-25
- `src.infrastructure.http.frontend-link.fillPath`:61-67

**Source Files:**

- `src/infrastructure/http/frontend-link.ts`
  - `src.infrastructure.http.frontend-link.fillPath` (L61-L67) - Class
  - `src.infrastructure.http.frontend-link.fillPath.path.replaceAll(`{${name}}`) callback` (L65-L65) - Function
- `src/infrastructure/observability/audit-changes.ts`
  - `src.infrastructure.observability.audit-changes.auditChanges.changes` (L80-L84) - Class
  - `src.infrastructure.observability.audit-changes.auditChanges.changes.fields.valued.filter() callback` (L82-L82) - Function
  - `src.infrastructure.observability.audit-changes.auditChanges.changes.map() callback` (L83-L83) - Function
- `src/modules/shop-tasks/domain/openings.ts`
  - `src.modules.shop-tasks.domain.openings.ShopOpening` (L21-L38) - Interface
  - `src.modules.shop-tasks.domain.openings.AmountMismatchFacts` (L80-L91) - Interface
  - `src.modules.shop-tasks.domain.openings.LegalDeadline` (L222-L227) - Interface
  - `src.modules.shop-tasks.domain.openings.RefundOwedAfterDispute` (L307-L323) - Interface
  - `src.modules.shop-tasks.domain.openings.DelayFacts` (L423-L436) - Interface
  - `src.modules.shop-tasks.domain.openings.bindsThisShipment` (L445-L446) - Class
  - `src.modules.shop-tasks.domain.openings.bindsThisShipment.FTC_JURISDICTIONS.some() callback` (L446-L446) - Function
- `src/modules/shop-tasks/services/delayed.ts`
  - `src.modules.shop-tasks.services.delayed.onFulfillmentOrderDelayed` (L19-L25) - Class
  - `src.modules.shop-tasks.services.delayed.onFulfillmentOrderDelayed.then() callback` (L25-L25) - Function
- `src/modules/shop-tasks/services/notices.ts`
  - `src.modules.shop-tasks.services.notices.removedFor` (L23-L32) - Class
  - `src.modules.shop-tasks.services.notices.removedFor.userIds.map() callback` (L27-L32) - Function
  - `src.modules.shop-tasks.services.notices.shopNotices` (L35-L193) - Class
  - `src.modules.shop-tasks.services.notices.shopNotices.onCartLinesRemoved` (L37-L38) - Method
  - `src.modules.shop-tasks.services.notices.shopNotices.onWishlistItemsRemoved` (L41-L42) - Method
  - `src.modules.shop-tasks.services.notices.shopNotices.onStockAlertSent` (L45-L57) - Method
  - `src.modules.shop-tasks.services.notices.shopNotices.onCartMergeRefused` (L60-L68) - Method
  - `src.modules.shop-tasks.services.notices.shopNotices.onFulfillmentOrderHoldNoticed` (L75-L93) - Method
  - `src.modules.shop-tasks.services.notices.shopNotices.onShipmentLost` (L100-L123) - Method
  - `src.modules.shop-tasks.services.notices.shopNotices.onFulfillmentOrderDelayedNotice` (L130-L151) - Method
  - `src.modules.shop-tasks.services.notices.shopNotices.onPurchaseHoldPlaced` (L154-L167) - Method
  - `src.modules.shop-tasks.services.notices.shopNotices.onPurchaseHoldPlaced.then() callback` (L167-L167) - Function
  - `src.modules.shop-tasks.services.notices.shopNotices.onReturnRequested` (L174-L192) - Method
  - `src.modules.shop-tasks.services.notices.shopNotices.onReturnRequested.then() callback` (L192-L192) - Function
- `src/modules/shop-tasks/services/tasks.ts`
  - `src.modules.shop-tasks.services.tasks.guarded` (L79-L83) - Class
  - `src.modules.shop-tasks.services.tasks.guarded.catch() callback` (L80-L83) - Function
  - `src.modules.shop-tasks.services.tasks.disputeTaskCarries` (L98-L106) - Class
  - `src.modules.shop-tasks.services.tasks.disputeTaskCarries.then() callback` (L105-L105) - Function
  - `src.modules.shop-tasks.services.tasks.disputeEndedNote` (L115-L124) - Class
  - `src.modules.shop-tasks.services.tasks.disputeEndedNote.then() callback` (L119-L122) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks` (L140-L410) - Class
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundOwedByHand` (L142-L152) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundOwedByHand.guarded('payment.refund_owed_by_hand') callback` (L146-L151) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundFailed` (L159-L180) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundFailed.guarded('payment.refund_failed') callback` (L160-L179) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundFailed.guarded('payment.refund_failed') callback.then() callback` (L162-L177) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundFailed.guarded('payment.refund_failed') callback.then() callback.then() callback` (L167-L176) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundReversed` (L188-L207) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundReversed.guarded('payment.refund_reversed') callback` (L189-L206) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundReversed.guarded('payment.refund_reversed') callback.then() callback` (L190-L205) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundReversed.guarded('payment.refund_reversed') callback.then() callback.then() callback` (L195-L204) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundClosed` (L210-L216) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundClosed.guarded('refund closed') callback` (L211-L215) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onAmountMismatch` (L219-L226) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onAmountMismatch.guarded('payment.amount_mismatch') callback` (L220-L225) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundUnrecorded` (L233-L243) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundUnrecorded.guarded('payment.refund_unrecorded') callback` (L237-L242) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onReturnRefundShort` (L251-L261) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onReturnRefundShort.guarded('payment.return_refund_short') callback` (L255-L260) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onReturnClosedByHand` (L264-L270) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onReturnClosedByHand.guarded('return.closed_by_hand') callback` (L265-L269) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onDispute` (L277-L303) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onDispute.guarded('payment dispute') callback` (L278-L303) - Function
  - `src.modules.shop-tasks.services.tasks.onDispute.guarded('payment dispute') callback.then() callback` (L289-L294) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onDispute.guarded('payment dispute') callback.then() callback` (L296-L301) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundOwedAfterDispute` (L312-L340) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundOwedAfterDispute.guarded('payment.refund_owed_after_dispute') callback` (L316-L339) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onRefundOwedAfterDispute.guarded('payment.refund_owed_after_dispute') callback.then() callback` (L321-L338) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onReviewFlagged` (L343-L349) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onReviewFlagged.guarded('purchase_hold.review_flagged') callback` (L347-L348) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onReviewCleared` (L352-L358) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onReviewCleared.guarded('purchase_hold.review_cleared') callback` (L353-L357) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onHoldOrphaned` (L361-L368) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onHoldOrphaned.guarded('inventory.hold_orphaned') callback` (L362-L367) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onOrderCanceled` (L371-L377) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onOrderCanceled.guarded('order.canceled') callback` (L372-L376) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onShipped` (L380-L393) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onShipped.guarded('shipment.shipped') callback` (L381-L392) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onShipped.guarded('shipment.shipped') callback.then() callback` (L387-L391) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onFulfillmentOrderCanceled` (L396-L402) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onFulfillmentOrderCanceled.guarded('fulfillment_order.canceled') callback` (L397-L401) - Function
  - `src.modules.shop-tasks.services.tasks.shopTasks.onDelayed` (L405-L409) - Method
  - `src.modules.shop-tasks.services.tasks.shopTasks.onDelayed.guarded('fulfillment_order.delayed') callback` (L406-L409) - Function

### User Seeding & Operational Maintenance
The seeding and repair core of the subsystem. scenarios/users.ts defines customerUsers (10 filler customers with pinned IDs from SEED_CUSTOMER_IDS, alternating consent/avatar) and namedUsers (the test-critical personas from personas.generated.yaml), exposing seedUsersCollection and seedNamedUsersCollection as the module-fixture entry points. scripts/ops/reapply-erasures.ts drains the audit sink and replays the erasure ledger after a snapshot restore, re-running every module's erase hook. scripts/ops/reencrypt.ts walks all enabled modules' reencrypt walks to move PII onto the newest key after a rotation. The webhooks repository.recordFailure and zammad metrics/repository provide the supporting infrastructure for tracking erase-job failures and pending-job age that the operational scripts depend on. This is the blank baseline that the furnished and shop scenarios layer on top of.

**Related Classes/Methods**:

- `scenarios.users.customerUsers`:195-211
- `scripts.ops.reapply-erasures.drainAuditSink`:66-69
- `scripts.ops.reencrypt.walks`:38-40
- `src.modules.webhooks.repository.recordFailure`:95-115
- `src.modules.zammad.metrics._zammadEraseJobsFailed`:50-57

**Source Files:**

- `scenarios/users.ts`
  - `scenarios.users.customerUsers.CUSTOMER_NAMES.map() callback` (L195-L210) - Function
  - `scenarios.users.customerUsers` (L195-L211) - Class
- `scripts/ops/reapply-erasures.ts`
  - `scripts.ops.reapply-erasures.drainAuditSink` (L66-L69) - Class
  - `scripts.ops.reapply-erasures.drainAuditSink.<function>` (L67-L69) - Function
  - `scripts.ops.reapply-erasures.drainAuditSink.<function>.setTimeout() callback` (L68-L68) - Function
- `scripts/ops/reencrypt.ts`
  - `scripts.ops.reencrypt.walks.enabledModules.flatMap() callback` (L38-L39) - Function
  - `scripts.ops.reencrypt.walks` (L38-L40) - Class
- `src/modules/webhooks/repository.ts`
  - `src.modules.webhooks.repository.recordFailure` (L95-L115) - Class
  - `src.modules.webhooks.repository.recordFailure.then() callback` (L107-L114) - Function
  - `src.modules.webhooks.repository.subjectIdsOf` (L229-L241) - Class
  - `src.modules.webhooks.repository.subjectIdsOf._id.$in.ids.map() callback` (L231-L231) - Function
  - `src.modules.webhooks.repository.subjectIdsOf.then() callback` (L235-L240) - Function
  - `src.modules.webhooks.repository.subjectIdsOf.then() callback.rows.flatMap() callback` (L237-L238) - Function
- `src/modules/zammad/client.ts`
  - `src.modules.zammad.client.findDataPrivacyTask.found` (L547-L549) - Class
  - `src.modules.zammad.client.findDataPrivacyTask.found.tasks.findLast() callback` (L548-L548) - Function
- `src/modules/zammad/metrics.ts`
  - `src.modules.zammad.metrics._zammadEraseJobsFailed` (L50-L57) - Class
  - `src.modules.zammad.metrics._zammadEraseJobsFailed.collect` (L54-L56) - Method
  - `src.modules.zammad.metrics._zammadEraseOldestPendingSeconds` (L63-L70) - Class
  - `src.modules.zammad.metrics._zammadEraseOldestPendingSeconds.collect` (L67-L69) - Method
- `src/modules/zammad/repository.ts`
  - `src.modules.zammad.repository.oldestPendingEraseJobAgeSeconds` (L574-L583) - Class
  - `src.modules.zammad.repository.oldestPendingEraseJobAgeSeconds.then() callback` (L581-L582) - Function
