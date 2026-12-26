/**
 * @module
 * Audit actions this module emits, declared by augmentation — see `modules/account/audit.ts` for
 * why, rather than a shared enum. `admin.` marks what only staff produce.
 */

/** The audit action strings this module fires, keyed by event. */
export const invoicingAuditActions = {
    /** Staff downloaded someone else's invoice PDF — financial and personal data leaving. */
    ADMIN_INVOICE_VIEWED: 'admin.invoice.viewed',
    /** Staff downloaded someone else's credit-note PDF — it carries the same buyer address. */
    ADMIN_CREDIT_NOTE_VIEWED: 'admin.credit_note.viewed',
    /** Staff issued a credit note by hand — a numbered legal document with no refund behind it. */
    ADMIN_CREDIT_NOTE_CREATED: 'admin.credit_note.created',
    /** Staff reversed a credit note: a debit note cancelled it. */
    ADMIN_CREDIT_NOTE_REVERSED: 'admin.credit_note.reversed',
    /** Staff downloaded someone else's debit-note PDF — it carries the same buyer address. */
    ADMIN_DEBIT_NOTE_VIEWED: 'admin.debit_note.viewed',
    /** Staff fixed a line's VAT category: the invoice was cancelled and issued again. */
    ADMIN_INVOICE_LINE_CATEGORY_FIXED: 'admin.invoice.line_category_fixed',
    /** Staff sent a rejected invoice to the e-invoice network again. */
    ADMIN_DOCUMENT_SENT: 'admin.document.sent',
    /** Staff listed the invoicing settings. */
    ADMIN_INVOICING_SETTING_VIEWED: 'admin.invoicing_setting.viewed',
    /** Staff added an invoicing setting entry. */
    ADMIN_INVOICING_SETTING_CREATED: 'admin.invoicing_setting.created'
} as const;

/** Augments infrastructure's audit action map with this module's own action strings. */
declare module '@infrastructure/observability/audit' {
    interface AuditActionMap {
        invoicing: (typeof invoicingAuditActions)[keyof typeof invoicingAuditActions];
    }
}
