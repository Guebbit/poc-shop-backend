/**
 * @module
 * The one `orders` write `shop-tasks` may call.
 *
 * Why `shop-tasks` is the friend:  it owns the account review's to-do, and staff closing that to-do
 * by hand is the review done.
 *
 * @see docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel
 */

export { closePurchaseHoldReview } from '../services/purchase-hold-records';
