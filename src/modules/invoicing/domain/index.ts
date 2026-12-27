/**
 * @module
 * Invoicing — domain layer: pure rules only, lint-guaranteed free of Express, Mongoose and every
 * tier.
 *
 * @see docs/understand/domain-layer.md#the-rule-enforced-by-lint
 */

export { creditShares } from './credit-shares';
export type { CreditableInvoice, RefundedGoods, CreditSplit } from './credit-shares';
export { blockingOnRow, remainderParts, returnedUnitsOf } from './remainder';
export type {
    Remainder,
    Adjustment,
    CreditedPart,
    BlockableNote,
    LineCategoryBlock
} from './remainder';
export { isReversibleNote, type ReversibleNote } from './reversal';
export { roomPerRow, keyOfRow, lineOfRow } from './rows';
export type { FrozenLine, GrossRow, ShippingShare, DocumentParts } from './rows';
export { asTaxItems } from './tax-items';
export { buyerRetentionEnd, isBuyerRetentionOver, buyerRetentionScanBound } from './retention';
export { stampOf, type StampRule } from './stamp';
export { countsTowardDigitalThreshold, type DigitalLineFacts } from './digital';
export { documentKindFor, type ConsumerInvoicePolicy } from './document-kind';
export {
    creditedTwice,
    overCreditedProducts,
    returnedInFull,
    type CountedGoods,
    type CountedNote,
    type OverCreditedProduct,
    type ReturnedInFull
} from './credited-twice';
