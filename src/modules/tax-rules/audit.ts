/**
 * @module
 * In any module: the audit actions it emits, declared by augmentation so the app-wide union grows
 * with the modules that are enabled — see AuditActionMap in
 * src/infrastructure/observability/audit.ts for why.
 * Here: list and add of the three entry kinds (rates, exemption reasons, country settings). Reads
 * are audited too: who looked at the records is a question the log should answer.
 *
 * @see docs/operate/winston.md#audit-events
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import { taxRulesAuditActions } from './rules.generated';

/** The audit action vocabulary this module owns, generated from rules.yaml. */
export { taxRulesAuditActions } from './rules.generated';

/** Registers this module's actions into the app-wide AuditActionMap union. */
declare module '@infrastructure/observability/audit' {
    interface AuditActionMap {
        taxRules: (typeof taxRulesAuditActions)[keyof typeof taxRulesAuditActions];
    }
}
