---
source: src/modules/payments/providers/registry.ts
source_sha256: 368abe3939aa369e7517aedea21ae37c085198a60af9a4e1b0641174b5eff879
context_sha256: abf44dca542981b278460c6647e34d07a9745553601ff1e1196d285635aa9574
generated_at: 2026-12-19T11:55:33.587286+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/registry.ts

## Purpose
Holds the process-wide registry of payment provider implementations. It is kept separate from `./index` so a test double can register itself without loading the payments config chain (the config store, `ibantools`). At runtime this file imports only the registry helper.

## Key elements
- `paymentProviderRegistry`: a registry of `PaymentProvider` created with `createSharedProviderRegistry('payments')`. It is shared across module instances, so a double registered at boot survives a module reset.
- `registerPaymentProvider(provider)`: registers or overrides an implementation under its own `provider.name`. That name is both the value `NODE_PAYMENT_PROVIDER` selects by and the value persisted on each payment, so the two cannot disagree.

## Relationships
- `src/infrastructure/runtime/provider-registry.ts`: supplies `createSharedProviderRegistry`, which builds the registry.
- `src/modules/payments/providers/index.ts`: supplies the `PaymentProvider` type. The import is type-only, so it adds no runtime dependency.
- `scenarios/support/doubles/payments/register.ts`: the `fake` test double lives there, and it is the kind of caller this file's separation exists for.
- The remaining neighbors (`repository.ts`, the `refunds`, `external-refunds`, `refund-sync` and `settlement` services, and the contract, disputes and webhook-rate-limit tests) are related in the dependency graph. The file content does not show how they use the registry.

## Notes
- Production registers nothing in this file. A real PSP adds its own file and makes one `registerPaymentProvider` call.
- Keep runtime imports out of this file. Pulling in `./index` at runtime would defeat its purpose of avoiding the config chain.
