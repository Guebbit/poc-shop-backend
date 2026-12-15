---
source: src/modules/payments/authorization-roles.yaml
source_sha256: d005db45d0430d00d5bc47be9156fd704e491b0cdcc9fe992ec017e2e8ad3a6a
context_sha256: 15c906c63b89b98bde034612e2ff9007cf846fac624c6fb0e3f86d1d8ae1b21c
generated_at: 2026-12-14T13:37:28.230398+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/authorization-roles.yaml

## Purpose
Declares which payment-related permission groups each role or audience holds from the payments module. Its contents are merged into `shared/rules/authorization-roles.generated.yaml` by `npm run regenerate`. The authorization model is documented in `docs/understand/authorization-model.md`.

## Key elements
A single top-level `grants` map from role name to a list of grant names:

- `manager`: `PaymentDisplay`
- `support`: `PaymentDisplay`
- `moderator`: `PaymentDisplay`, `PaymentRecording`, `PaymentRefunding`
- `admin`: `PaymentDisplay`, `PaymentRecording`, `PaymentRefunding`
- `unverified`: `PaymentOwn`
- `customer`: `PaymentOwn`

## Relationships
- `src/modules/payments/authorization.yaml` is the module's other authorization file. The grant names used here (`PaymentDisplay`, `PaymentRecording`, `PaymentRefunding`, `PaymentOwn`) are presumably defined there, but this file's content doesn't show that.

## Notes
- This file is a source input. The merged output is generated, so changes belong here and are applied by running `npm run regenerate`.
- A comment explains why `manager` has `PaymentDisplay`. Managers cancel paid orders, which refunds them, so they need to read the money. Refunding itself stays a separate `create:Refund` permission and is not granted here.
- `unverified` and `customer` get only `PaymentOwn`. The staff roles get the broader display, recording, and refunding grants.
