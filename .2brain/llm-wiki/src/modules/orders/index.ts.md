---
source: src/modules/orders/index.ts
source_sha256: 4c8143bd9dad551ce6f3456f82789c24cc470710c789a055dea616240cb33fa4
context_sha256: 078d01b6a15d1644b754b98f04074281722812fd554cd20eaa913518a633199c
generated_at: 2026-12-14T13:21:01.210242+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/index.ts

## Purpose
Public barrel of the Orders module. It is the only surface a sibling module may import. Internals such as `orderRepository` and the model's runtime stay private to the module.

## Key elements
- `export * from './services'`: re-exports the service layer. Per the file's doc comment, this includes the one function that writes a new order.
- `export * from './domain'`: re-exports the domain layer.
- `export * from './events'`: re-exports the module's events.
- `export * from './emails'`: re-exports the module's emails.
- `export type * from './model'`: re-exports the model as types only, so the model's runtime is not exposed.

## Relationships
- The neighbors in `src/modules/cart/` (checkout, reorder and view services, the post-checkout controller, and integration tests) and `src/modules/delivery/` (module, presenter and services) are the sibling-module consumers. They are expected to import from this barrel and not from Orders internals.
- The doc comment says the checkout in `@modules/cart` and Orders' own `create` both go through the same order-placing service function. Neither writes to the collection directly.
- Orders' own reach into the `users` module is not part of this barrel. The doc comment says it is handled in Orders' `module.ts`.

## Notes
- The model is exported with `export type *`. Other modules can use its types but get no runtime values from it.
- `orderRepository` is deliberately not re-exported. All new-order writes must go through the order-placing service function.
- The doc comment links to `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` for the "published language" rationale.
