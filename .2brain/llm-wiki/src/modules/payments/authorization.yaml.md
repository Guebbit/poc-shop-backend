---
source: src/modules/payments/authorization.yaml
source_sha256: 9baaeb172d75cd69974ebacd346d9da2c9c6ad497e9029445b7459599ec93df0
context_sha256: 4caa80be25d4183b11b9351d531d7e788e1242ad3e7c219c707c754ebcf19009
generated_at: 2026-12-19T11:51:57.610093+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/authorization.yaml

## Purpose
Declares the payments module's authorization model in YAML. It defines the permission rules (action, subject, scope, optional conditions and step-up requirement) and groups them into named sets. Each set wraps a single rule, so access can be granted at a fine-grained level.

## Key elements
- **`rules`**: five tenant-scoped permission rules for the payments module:
  - `read:Payment`: read the caller's own payments. It has `credential: false` and the condition `userId: $caller.id`.
  - `display:Payment`: read every payment in the shop. The description names support desk and shop manager use.
  - `create:Payment`: record a payment that arrived outside the provider (cash, transfer, by hand). Requires `stepUp: critical`.
  - `create:Refund`: return money to the payer, in whole or in part. Requires `stepUp: critical`.
  - `update:Payment`: mark a payment refunded past what was paid as reconciled, with a reason. It has no step-up.
- **`sets`**: named bundles, each containing one rule referenced as `action:Subject`:
  - `PaymentOwn` → `read:Payment`
  - `PaymentDisplay` → `display:Payment`
  - `PaymentRecording` → `create:Payment`
  - `PaymentRefunding` → `create:Refund`
  - `PaymentReconciling` → `update:Payment`

## Relationships
- Its neighbor `authorization-roles.yaml` sits in the same module directory. This file doesn't reference it, and nothing in this file shows how the two connect. By their names, roles are the likely consumer of these sets, but that isn't visible here.

## Notes
- The comments say `create:Payment` and `create:Refund` share the `critical` step-up tier. The reasons given are that money is leaving the shop or that the shop is now on the hook for money it has to have received, and that an admin's fresh confirmation is the only proof.
- `update:Payment` deliberately has no step-up. The comment says it moves no money and writes an audit row with the reason.
- Only `read:Payment` has `conditions` (an ownership check on `$caller.id`) and `credential: false`. The other rules are not restricted per caller in this file.
- Rule references in sets use the `action:Subject` form.
