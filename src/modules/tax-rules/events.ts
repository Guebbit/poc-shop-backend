/**
 * @module
 * Domain events this module emits, declared in `./asyncapi.domain-events.yaml`.
 */

import type { DomainEventName } from '@kernel/events';

/** Exported so an emitter and its listeners share one spelling instead of duplicated literals. */
export const TAX_RATE_ADDED = 'tax_rate.added' satisfies DomainEventName;
