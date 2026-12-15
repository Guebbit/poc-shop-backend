---
source: src/modules/addresses/module.ts
source_sha256: a2e4ca0f976ed090c868af3bd389798484ddf0d3520b9526086c48739642b0d9
context_sha256: 233369d8eefce05c0aaf72dc5e9d4618a17fbc4aa020f8ce3af30c14b8e7b7ad
generated_at: 2026-12-14T12:03:24.705682+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/module.ts

## Purpose
Manifest entry for the `addresses` module, which owns the address book: one document per user, holding the shipping addresses that `cart`'s checkout resolves against. It is a separate module so nothing needs to import `account` for it. It shares the `/account` URL prefix with `account`.

## Key elements
- **Default export** is an object declared `satisfies AppModule`. Its fields are:
  - `name: 'addresses'`.
  - `mounts`: mounts the `router` from `./routes` at base path `/account`.
  - `config`: `[addressesConfig.slice]`, which contributes this module's config slice.
  - `personalData`: one section, `addresses`, with three hooks:
    - `collect` returns `addressService.list(userId)`, reduced to its `addresses` array.
    - `erase` calls `addressService.removeByUserId(userId, session)`. The code comment says this runs in the same transaction as account destruction.
    - `minimise` is `addressService.minimise`. A comment describes the book as re-enterable convenience data, and the first thing an idle account drops.
  - `reencrypt`: `addressService.reencrypt`. A comment says every entry's name, street, city, zip, country and phone are PII-encrypted.
  - `locales`: the `locales` directory next to the module.

## Relationships
- `src/kernel/registry.ts`: provides the `AppModule` type that the manifest must satisfy.
- `src/modules/addresses/service.ts`: `addressService` supplies the `list`, `removeByUserId`, `minimise` and `reencrypt` behaviour wired into the hooks.
- `src/modules/addresses/routes.ts`: supplies the `router` mounted at `/account`.
- `src/modules/addresses/config.ts`: supplies `addressesConfig`, whose `slice` is registered.
- `src/modules/addresses/module.yaml`: sits alongside this file as a neighbour in the dependency graph. The file's content does not show how the two relate.
- `users` reaches this module only through the `personalData` hooks, never by import. `src/modules/users/tests/integration/minimise-addresses.test.ts`, `src/modules/users/tests/integration/minimise-orders.test.ts` and `tests/integration/erasure-shop.test.ts` are related tests in the graph. `src/modules/addresses/tests/integration/reencrypt.test.ts` is the matching test for the `reencrypt` hook.

## Notes
- The module doc says `cart` is the only sibling consumer. `cart`, `wishlist`, `payments` and `orders` use the same pattern of declaring `personalData` on their own collection.
- Mounting two routers on `/account` costs one auth resolution, not two. The doc points to `getAuth`'s early return in `src/kernel/middlewares/authorizations.ts` for the reason.
- More detail is in `docs/modules/addresses.md#its-neighbourhood`.
