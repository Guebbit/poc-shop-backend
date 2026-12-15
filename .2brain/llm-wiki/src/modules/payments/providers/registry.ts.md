---
source: src/modules/payments/providers/registry.ts
source_sha256: 368abe3939aa369e7517aedea21ae37c085198a60af9a4e1b0641174b5eff879
context_sha256: 766269a91f852742a922d010b2161054d73ca17ed0be74cbc8aa3932e956a9fe
generated_at: 2026-12-15T06:26:10.666651+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/providers/registry.ts

## Purpose
Holds the payment provider registry in its own file. A test double can register itself without loading the whole payments module. This file imports only the registry helper at runtime, whereas `./index` pulls in the payments config chain (the config store and `ibantools`). Production registers nothing here. A real PSP adds its own file and makes one `registerPaymentProvider` call.

## Key elements
- `paymentProviderRegistry` is a shared registry of `PaymentProvider` implementations, created with `createSharedProviderRegistry<PaymentProvider>('payments')`. It is shared across module instances, so a double registered at boot survives a module reset.
- `registerPaymentProvider(provider)` adds an implementation, or overrides one in a test, under `provider.name`. That name is the value `NODE_PAYMENT_PROVIDER` selects by and the value persisted on each payment, so the two can't disagree.

## Relationships
- `src/infrastructure/runtime/provider-registry.ts` supplies `createSharedProviderRegistry`, which builds the registry.
- `src/modules/payments/providers/index.ts` is where the `PaymentProvider` type comes from. It is a type-only import, so it adds no runtime dependency.
- `scenarios/support/doubles/payments/register.ts` is where the `fake` test double lives. It registers itself through this file.
- The remaining neighbors are the repository, the refund services (`refunds.ts`, `external-refunds.ts`, `refund-sync.ts`) and the contract, dispute and webhook-rate-limit tests. They sit in the same dependency graph. Nothing in this file shows how they use the registry.

## Notes
- Keep runtime imports out of this file. The cheap, config-free load is the reason it is separate from `./index`.
- Registration uses `provider.name`, so a provider's name is also its selection key and its persisted identifier.
