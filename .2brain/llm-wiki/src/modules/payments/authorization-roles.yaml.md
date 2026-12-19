---
source: src/modules/payments/authorization-roles.yaml
source_sha256: a19e025be8870bbba523a64ecdc620a8ecf05c862658f66a19a281efb0ccbef9
context_sha256: 15c906c63b89b98bde034612e2ff9007cf846fac624c6fb0e3f86d1d8ae1b21c
generated_at: 2026-12-19T11:51:51.483416+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/authorization-roles.yaml

## Purpose
Declares which payment permission groups each role and audience holds within the payments module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` when `npm run regenerate` runs. The authorization model is described in `docs/understand/authorization-model.md`.

## Key elements
A single top-level `grants:` map from role name to a list of permission group names:

- `manager`: `PaymentDisplay`
- `support`: `PaymentDisplay`
- `moderator`: `PaymentDisplay`, `PaymentRecording`, `PaymentRefunding`, `PaymentReconciling`
- `admin`: `PaymentDisplay`, `PaymentRecording`, `PaymentRefunding`, `PaymentReconciling`
- `unverified`: `PaymentOwn`
- `customer`: `PaymentOwn`

## Relationships
- The neighbor `src/modules/payments/authorization.yaml` is the other authorization file in the payments module. This file only references the group names (`Payment*`) and doesn't define them. Where they are defined isn't visible here.

## Notes
- The file is a source input. The merged output is `shared/rules/authorization-roles.generated.yaml`, which comes from `npm run regenerate`, so changes take effect through regeneration.
- The comment on `manager` says managers cancel paid orders, which refunds them, so they get read access (`PaymentDisplay`). Refunding itself stays under `create:Refund`, so `manager` doesn't get `PaymentRefunding`.
- Only `moderator` and `admin` hold the write-side groups (`PaymentRecording`, `PaymentRefunding`, `PaymentReconciling`). Their grants are identical.
- `unverified` and `customer` hold only `PaymentOwn`.
