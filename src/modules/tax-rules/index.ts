/**
 * @module
 * In any module: the public barrel, the only surface a sibling may import. It exports services,
 * domain rules, events and emails, and the model's TYPES. Never a repository, the model's runtime
 * value, a wiring file or factories.ts.
 * Here: the tax-rules service (the two reads the app asks, `rateFor` and `countryRulesAt`), its
 * event name and the row types.
 *
 * @see docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel
 * @see docs/modules/tax-rules.md#its-neighbourhood
 */

export * from './events';

export * from './services';

export type * from './model';
