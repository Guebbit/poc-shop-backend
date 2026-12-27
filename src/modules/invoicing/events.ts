/**
 * @module
 * Domain events this module emits, declared in `./asyncapi.domain-events.yaml`. All seven go through
 * the outbox. Six are written in the transaction of the document they are about;
 * `line_category_blocked` in one of its own, after the correction it refused aborted.
 */

import type { DomainEventName } from '@kernel/events';

/** See the `invoicing.credit_note_short` channel in `asyncapi.domain-events.yaml`. */
export const INVOICING_CREDIT_NOTE_SHORT = 'invoicing.credit_note_short' satisfies DomainEventName;

/** See the `invoicing.credited_twice` channel in `asyncapi.domain-events.yaml`. */
export const INVOICING_CREDITED_TWICE = 'invoicing.credited_twice' satisfies DomainEventName;

/** See the `invoicing.einvoice_rejected` channel in `asyncapi.domain-events.yaml`. */
export const INVOICING_EINVOICE_REJECTED = 'invoicing.einvoice_rejected' satisfies DomainEventName;

/** See the `invoicing.digital_cross_border_near_pause` channel in `asyncapi.domain-events.yaml`. */
export const INVOICING_DIGITAL_CROSS_BORDER_NEAR_PAUSE =
    'invoicing.digital_cross_border_near_pause' satisfies DomainEventName;

/** See the `invoicing.invoice_reissued_adjusted` channel in `asyncapi.domain-events.yaml`. */
export const INVOICING_INVOICE_REISSUED_ADJUSTED =
    'invoicing.invoice_reissued_adjusted' satisfies DomainEventName;

/** See the `invoicing.stamp_outside_sdi` channel in `asyncapi.domain-events.yaml`. */
export const INVOICING_STAMP_OUTSIDE_SDI = 'invoicing.stamp_outside_sdi' satisfies DomainEventName;

/** See the `invoicing.line_category_blocked` channel in `asyncapi.domain-events.yaml`. */
export const INVOICING_LINE_CATEGORY_BLOCKED =
    'invoicing.line_category_blocked' satisfies DomainEventName;
