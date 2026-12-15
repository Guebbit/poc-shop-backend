---
source: src/modules/cart/authorization.yaml
source_sha256: 5c38c258ee4864ca64fcea4b703d134e17bd035313c32e1b8617da22193c0200
context_sha256: 6e928506d195ba1dcf2e627332878977138380f58678e6e81526cc3c225599ca
generated_at: 2026-12-14T12:17:42.437894+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/authorization.yaml

## Purpose
Declares the authorization vocabulary for the cart module's one gated operation: spending the basket (checkout). It adds a custom `checkout` action, a single rule for `checkout:Cart`, and a permission set that bundles that rule. Other cart operations (add, remove, set quantity) have no rules because a basket belongs to its owner, and any signed-in account can use one, staff included.

## Key elements
- **`actions: checkout`**: A custom verb. CRUD has no verb for "spend the basket", and `create` on `Cart` would not say what changed.
- **Rule `checkout:Cart`**:
  - `module: cart`, `scope: tenant`.
  - Description: spend the caller's own basket, placing an order and starting payment.
  - `deniedCode: EMAIL_NOT_VERIFIED`. A refused customer gets a 403 telling them to confirm their email, not the generic `requirePermission` wording. The comment gives the message key as `t('generic.error-<deniedCode, kebab-cased>')`.
- **Set `CartCheckout`**: `module: cart`. It contains the single rule `checkout:Cart`.

## Relationships
- `authorization-roles.yaml` is the neighbor most likely to reference the `CartCheckout` set or the `checkout:Cart` rule when granting it to roles. This file does not assign anything to roles itself.
- `openapi.yaml` is the cart API spec. Nothing in this file points to it directly.

## Notes
- The action is `checkout` and not `create` on `Order`. `create:Order` already means raising an order on someone else's behalf. Reusing it would give an identical CASL tuple, indistinguishable once packed for the browser.
- The rule exists because the check is about the account (an unproven address must not place an order), and the file's comments say that belongs on a rule, not a route mount.
- Basket contents stay ruleless. Only spending the basket is gated.
- The file's comments point to `docs/understand/authorization.md` for the wider authorization model.
