---
source: scenarios/support/doubles/payments/register.ts
source_sha256: 9ffce5280ee469180ad27980961394396eed61562f1eec3efde1290adc949d2d
context_sha256: 821996b02874640a6aff63a6adfae5a45d3617382ff5c3ab064ff845588e9906
generated_at: 2026-12-14T10:09:32.632860+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/support/doubles/payments/register.ts

## Purpose
Registers the fake payment service provider (PSP) in the payments registry as a lazy stand-in. Registering loads nothing. The real fake in `./fake` is dynamically imported only when something first calls a provider method, such as opening an intent. The file sits in its own folder alongside `./fake` because `payments` is a `tier:shop` module. The core tiers carry no such folder, and a generated modules file is rebuilt from the folders that remain.

## Key elements
- `registerDouble()` (exported): calls `registerPaymentProvider` with the lazy provider, so the fake is registered under the name `fake`.
- `lazyFakePaymentProvider` (module-private): a `PaymentProvider` named `'fake'`. It implements `prepare`, `confirm`, `retrieve`, `refund`, `retrieveRefund`, `listRefunds`, `cancel` and `parseWebhook`. Each method loads the real provider and forwards its arguments to the matching method on it.
- `loadFakePaymentProvider()` (module-private): runs `import('./fake')` and resolves to `fakePaymentProvider`.

## Relationships
- `./fake` (`fake.ts`): the source of the real `fakePaymentProvider`, imported dynamically and never statically.
- `src/modules/payments/providers/registry.ts`: supplies `registerPaymentProvider`, which `registerDouble` calls.
- `src/modules/payments/providers/index.ts`: supplies the `PaymentProvider` type, imported as a type only, that the lazy wrapper implements.

## Notes
- Each method looks up the target method on the loaded object at call time. A test's `jest.spyOn(fakePaymentProvider, 'refund')` on the real object therefore still intercepts calls made through the registry.
- Every provider method returns a promise, because each one waits on the dynamic import first. The wrapper itself keeps no cached copy of the provider.
