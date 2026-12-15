---
source: src/modules/payments/authorization.yaml
source_sha256: f0b08fec7abc3f37d042240a02a0f60115629aef8263b8bf21939ab9d23f1a75
context_sha256: 62d764393ee0da21039dbc3efc17114b11ba364a660832f19b4d94b901af337f
generated_at: 2026-12-14T13:37:40.229699+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `payments` module. Each rule names an action on a subject (`Payment` or `Refund`) at tenant scope, and each set bundles rules under a name so permissions can be granted as units.

## Key elements
**Rules** (all `module: payments`, `scope: tenant`):
- `read:Payment`: read the caller's own payments. It has `credential: false` and the condition `userId: $caller.id`.
- `display:Payment`: read every payment in the shop. The description names the support desk and shop managers as the intended users.
- `create:Payment`: record a payment that arrived outside the provider (cash, transfer, by hand). It requires `stepUp: critical`.
- `create:Refund`: return money to the payer, in whole or in part. It requires `stepUp: critical`.

**Sets**, each wrapping exactly one rule:
- `PaymentOwn` contains `read:Payment`.
- `PaymentDisplay` contains `display:Payment`.
- `PaymentRecording` contains `create:Payment`.
- `PaymentRefunding` contains `create:Refund`.

## Relationships
- `authorization-roles.yaml` is the likely place where these sets are assigned to roles. This file doesn't reference it.
- `openapi.yaml` is the payments API spec. This file doesn't reference it, so any link between its operations and these rules is not visible here.
- `src/modules/returns/authorization.yaml` and `src/modules/returns/openapi.yaml` are the returns module's counterparts. Nothing in this file references them.

## Notes
- `stepUp: critical` appears only on `create:Payment` and `create:Refund`. The comments say these are the highest-risk actions. Recording a payment commits the shop to money it must actually have received. A refund is money leaving the shop and can't be undone by another request. The comments say a stolen access token isn't enough proof to perform either.
- Only `read:Payment` has an ownership condition (`userId: $caller.id`). `display:Payment` has no conditions.
- Only `read:Payment` sets `credential: false` explicitly. The other rules leave it unset.
- Set rule entries use the `action:Subject` format.
