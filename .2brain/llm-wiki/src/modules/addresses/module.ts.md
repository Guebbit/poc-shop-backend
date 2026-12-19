---
source: src/modules/addresses/module.ts
generated_at: 2026-12-19T11:18:50.904108+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/addresses/module.ts

## Purpose
Manifest entry for the `addresses` module, which owns the address book: one document per user holding the shipping addresses that checkout resolves against. It is a standalone module so nothing needs to import `account`. It declares how the module plugs into the app (routes, config, personal-data hooks, re-encryption, locales).

## Key elements
- **Default export** (`satisfies AppModule`) with these fields:
  - `name: 'addresses'`.
  - `mounts`: mounts the `router` from `./routes` at `/account`.
  - `config`: contributes `addressesConfig.slice`.
  - `personalData`: a single `addresses` section with three hooks:
    - `collect` returns `addressService.list(userId)`'s `addresses`.
    - `erase` calls `addressService.removeByUserId(userId, session)`. It runs inside the same transaction as the account deletion.
    - `minimise` is `addressService.minimise`. It is the first thing dropped for an idle account, because the book is re-enterable convenience data.
  - `reencrypt`: `addressService.reencrypt`. Every entry's name, street, city, zip, country and phone are PII-encrypted.
  - `locales`: the `locales` directory next to the module.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type that the export is checked against.
- `src/modules/addresses/service.ts`: `addressService` provides `list`, `removeByUserId`, `minimise` and `reencrypt`.
- `src/modules/addresses/routes.ts`: provides the `router` that is mounted.
- `src/modules/addresses/config.ts`: provides `addressesConfig.slice`.
- `src/modules/addresses/openapi.yaml`: this file does not reference it.
- `src/modules/cart/module.ts`: `cart`'s checkout is the only sibling module that consumes addresses.
- `users` reaches the address book only through the `personalData` hooks here, never by importing it. The integration tests `src/modules/users/tests/integration/minimise-addresses.test.ts`, `src/modules/users/tests/integration/minimise-orders.test.ts` and `tests/integration/erasure-shop.test.ts` exercise these flows. `src/modules/addresses/tests/integration/reencrypt.test.ts` covers re-encryption.

## Notes
- The `/account` prefix is shared with the `account` module. According to the header comment, two routers on that prefix cost one auth resolution (see `getAuth`'s early return in `src/kernel/middlewares/authorizations.ts`).
- `cart`, `wishlist`, `payments` and `orders` each declare their own collection through the same `personalData` pattern.
- The doc comment on `name`/`mounts` mentions event subscriptions, but this manifest declares none.
- Further docs: `docs/modules/addresses.md#its-neighbourhood`.
