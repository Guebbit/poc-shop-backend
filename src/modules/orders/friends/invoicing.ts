/**
 * @module
 * The one `orders` write `invoicing` may call, and the read beside it that words it.
 *
 * Why `invoicing` is the friend: the line-category fix reissues the invoice, and the order's line is
 * changed in the same transaction so the two never disagree on VAT.
 *
 * @see docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel
 */

export { applyLineCategoryFix, lineCategoryFix } from '../services/line-category';
export type { LineCategoryFix } from '../services/line-category';
