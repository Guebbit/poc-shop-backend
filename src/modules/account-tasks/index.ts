/**
 * @module
 * Account-tasks — public barrel; the only surface a sibling may import. The module owns no event
 * of its own, so what is published is the opening rule and the service.
 *
 * @see docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel
 * @see docs/modules/account-tasks.md#its-neighbourhood
 */

export * from './domain';

export * from './services';
