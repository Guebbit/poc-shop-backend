---
source: src/modules/delivery/tests/integration/destination.test.ts
source_sha256: 1d9ca0a7b371b879d11a639214c417903364fbae6ea9a499535f252f881abb2e
context_sha256: c02b6ba824a702b3a3809358ad2670dff2935ac04c785d6001b1a04466b17b19
generated_at: 2026-12-14T12:35:28.259859+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/delivery/tests/integration/destination.test.ts

## Purpose
Integration tests (real Mongo via `setupTestDb`) for the per-shipment shipping-address copy. Each shipment stores its own encrypted snapshot of the order's address at the time it ships. Correcting the order's address later doesn't change parcels that already shipped. The tests cover encryption at rest, exposure on the wire and in the account export, scrubbing, and PII key rotation.

## Key elements
- `admin`: `callerContextAs('admin')`, used as the caller context for every action.
- `FIRST` / `SECOND`: the original address (Milano) and a redirected address that differs in street and zip.
- `twoUnitOrder()`: creates a fresh buyer, a product at 10.00, and a `processing` order of 2 units shipping to `FIRST`. It uses a module-level `buyers` counter to keep emails unique.
- `shipUnits(orderId, productId, quantity)`: ships some units of the order's single fulfillment order through `deliveryService.shipFulfillmentOrder`.
- Test groups:
  - **"a shipment keeps where it went"**:
    - The destination matches `FIRST` in the service result. The raw stored document doesn't contain the street or phone in plaintext, but does contain a `destination` field.
    - After `orderService.correctShippingAddress`, the first parcel keeps the old street and the second gets the new one. Shipment numbers are 1 and 2.
    - Digital fulfillments and orders with no shipping address store no destination. Both are shipped, and the test expects exactly two shipments, each with `destination === undefined`.
    - `presentExportShipment` includes the destination.
  - **"scrubbing the order scrubs the copy"**: `deliveryService.scrubDestinations` unsets destinations only for the given order. It returns `1` on the first run and `0` on a rerun, and the other order's shipment is untouched.
  - **"rotating the PII key"**: with `NODE_PII_ENCRYPTION_KEY` overridden to a ring of a new key plus the old one, `deliveryModule.reencrypt(false)` rewrites 6 values on the first run and 0 on the second. The `city` field then carries the new key version (`keyVersionOf`) and still decrypts to `Milano` via `decryptDestination`.

## Relationships
- **Delivery module**:
  - `src/modules/delivery/services/index.ts`: `deliveryService` provides shipping, fulfilling, listing and scrubbing.
  - `src/modules/delivery/model.ts`: `shipmentModel` is queried directly for raw and lean documents.
  - `src/modules/delivery/presenter.ts`: `presentExportShipment` is checked for the export shape.
  - `src/modules/delivery/pii.ts`: `decryptDestination` decrypts the stored destination.
  - `src/modules/delivery/module.ts`: `deliveryModule` provides the `reencrypt` hook.
- **Test factories**:
  - `src/modules/delivery/tests/factories.ts`: `fulfillmentOrdersOf`, `shipmentsOf`.
  - `src/modules/orders/tests/factories.ts`: `createOrder`, `seedDigitalOrder`, `toOrderItem`.
  - `src/modules/products/tests/factories.ts`: `createProduct`.
  - `src/modules/users/tests/factories.ts`: `createUser`.
- **Orders**: `src/modules/orders/index.ts` supplies `orderService`, whose `correctShippingAddress` redirects the remaining units. `src/modules/orders/services/index.ts` is also a graph neighbor.
- **Security**: `src/infrastructure/security/versioned-secret.ts` provides `parseVersionedKeyRing` and `keyVersionOf`, used to verify the rotation.
- **Types**: `src/types/index.ts` provides `OrderStatus`.
- **Test support**: `tests/support/callers.ts` (`asAdmin`, `callerContextAs`) and `tests/support/environment.ts` (`withEnvironmentOverrides`).

## Notes
- The rotation test expects `rewritten` to be 6 for a single shipment. The file doesn't say which fields these are, but the destination has at least six fields (fullName, street, city, zip, country, phone).
- The key rotation is applied through an environment override, which is scoped to the callback passed to `withEnvironmentOverrides`.
- `setupTestDb` is imported from `@tests/setup-test-db`.
