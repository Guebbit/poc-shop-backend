---
source: src/modules/invoicing/tests/integration/reencrypt.test.ts
source_sha256: d055f38ed0090750b350226355c28c6b2f214e56e180b25f1efd0fe842e6df1c
context_sha256: b898ba510b30275fbfb8f18abc513936cd4ab028e9945d2cf967815b1165d771
generated_at: 2026-12-14T12:50:11.728793+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/tests/integration/reencrypt.test.ts

## Purpose
Integration test for the invoicing module's `reencrypt` operation. It checks that the buyer billing address frozen on an invoice is rewritten from the old PII key to the newest key in a rotated key ring. It also checks that the data still decrypts under the invoice's own id, and that a second run changes nothing.

## Key elements
- **`setupTestDb()`**: sets up the test database for the suite.
- **`beforeEach`**: registers the users, products, inventory, orders and invoicing modules through `registerModules`.
- **`afterEach`**: calls `resetDomainEvents()` to clear domain event state between tests.
- **`describe('invoicing reencrypt')`** has one test, "moves the buyer address to the newest key, and a second run changes nothing". The test does the following:
  1. Creates a user, a product priced `10.00`, and an order with a full billing address (name, street, city, zip, country `GB`, VAT number).
  2. Calls `markPaid` on the order, then `waitForInvoice` to get the generated invoice.
  3. Builds a rotated key ring, `'new-pii-key-material,test-pii-encryption-key'`, and takes the first entry from `parseVersionedKeyRing` as `newKey`.
  4. Under `withEnvironmentOverrides({ NODE_PII_ENCRYPTION_KEY: rotation })`, runs `invoicingModule.reencrypt(false)` twice. The first run must report `rewritten` as `6` and the second `0`.
  5. Reloads the raw invoice with `invoiceModel.findById`. It asserts that `keyVersionOf(billingAddress.city)` equals `newKey.version`. It also asserts that `decryptInvoiceParty(..., 'invoice', raw._id)` returns city `London` and VAT number `GB123456789`.

## Relationships
- **`@kernel/registry` and `@kernel/events`**: `registerModules` wires the modules, and `resetDomainEvents` cleans up.
- **Module files** (`users`, `products`, `inventory`, `orders`, `invoicing` `module.ts`): registered together. The invoicing module supplies the `reencrypt` method under test.
- **`orders/friends/payments`**: `markPaid` triggers invoice creation.
- **Factories** (`products/tests`, `orders/tests`, `invoicing/tests/factories`, plus `createUser` from `users/tests/factories`): build the fixtures. `waitForInvoice` waits for the invoice to exist.
- **`invoicing/model`**: `invoiceModel` is used to read the stored document directly.
- **`invoicing/pii`**: `decryptInvoiceParty` verifies decryption.
- **`infrastructure/security/versioned-secret`**: `parseVersionedKeyRing` and `keyVersionOf` identify the new key and the key version of the stored value.

## Notes
- The expected `rewritten` count of `6` is hard-coded. The test does not say what it counts, and the address has six fields.
- The old key in the ring, `test-pii-encryption-key`, is presumably the test environment's existing PII key. That is inferred from its name and is not shown in this file.
- `reencrypt(false)` is called with a single boolean argument. The test does not say what it means.
- The invoice is created asynchronously through domain events, which is why the test calls `waitForInvoice` instead of reading the invoice immediately.
