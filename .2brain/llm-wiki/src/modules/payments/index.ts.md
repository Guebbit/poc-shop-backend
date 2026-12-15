---
source: src/modules/payments/index.ts
source_sha256: 7b756209e0dbc912b78912333e040f2032d8da9f3aa298e3837408879d2cd5dc
context_sha256: 19cb823df2358006ee38ca4712660c76074bc7b49c066d832a65f2fc4f4342f1
generated_at: 2026-12-14T13:39:20.821125+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/index.ts

## Purpose
Public barrel for the payments module. It is the only surface sibling modules may import from. It re-exports the module's services, domain, events, emails and model types. Internals such as `paymentRepository` and the model's runtime stay private, so writes can't bypass the provider-confirmed settlement flow in `src/modules/payments/services/settlement.ts`.

## Key elements
- `export * from './services'`: the module's service functions.
- `export * from './domain'`: domain exports.
- `export * from './events'`: the module's events.
- `export * from './emails'`: the module's email exports.
- `export type * from './model'`: model types only, with no runtime values.

## Relationships
- Re-exports from `src/modules/payments/services/index.ts`, `src/modules/payments/domain/index.ts`, `src/modules/payments/events.ts`, `src/modules/payments/emails.ts` and `src/modules/payments/model.ts` (types only).
- Other modules import payments through this barrel. Neighbors in this graph that do so include:
  - `src/modules/cart/services/checkout.ts`
  - `src/modules/invoicing/module.ts`
  - `src/modules/invoicing/services/issue-credit-note.ts`
  - `src/modules/returns/module.ts`
- Several test files also depend on it: the cart integration tests, the invoicing credit-note tests and the account shop contract test.
- `scenarios/support/doubles/payments/levers.ts` is also a neighbor.

## Notes
- Because the model is exported as `export type *`, consumers get types but no model runtime. Anything outside the module needs a service to write payment data.
- The file's doc comment points to `docs/understand/strategic-ddd.md` (the "published language — the barrel" section) and `docs/modules/payments.md`.
