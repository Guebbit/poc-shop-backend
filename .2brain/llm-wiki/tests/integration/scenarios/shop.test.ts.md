---
source: tests/integration/scenarios/shop.test.ts
source_sha256: 4d80a4dc3ccff17219b9564cee55b5e4e8148f330be3f65298f9d1610ac5f248
context_sha256: 2f19395cba42d7ed89b6bb1ac60587b6f16e334e92bdf3b5f6ee272cc5426b2d
generated_at: 2026-12-14T15:49:06.567355+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scenarios/shop.test.ts

## Purpose
Integration test that builds the `shop` scenario once for real (seeded, then driven through the app's own checkout, payment, shipping, refund and admin endpoints, then backdated) and checks the resulting database. It uses the same `buildScenario` that `npm run demo` and `scenario:apply` use. It makes four claims: every module's `scenario.shop` guarantee resolves to a subject with none left over; each subject id names a row that exists; each row has the property its name claims, checked where the consumer looks; and a produced row, read back as `GET`/`POST` would serve it, is valid input to the contract's response schema.

## Key elements
- `beforeAll(connect)` / `afterAll(disconnect → emptyFileSandbox)`: uses `connect`/`disconnect` instead of `setupTestDb()`, because `setupTestDb` empties the database before each `it()` and the database is the subject here. The file sandbox is emptied because the build uploads a product picture through the real route.
- `BUILD_TIMEOUT_MS` (300 000): timeout for the single build, which involves about twelve password-hash logins and several hundred HTTP round trips.
- `const { app } = createApp()`: creates the app, registering every enabled module, including the `products` translatables declaration. `buildScenario('shop', app)` fills the module-level `subjects` map (guarantee name → row id).
- `wireShape`: JSON round-trip that turns `Date` and `ObjectId` into the strings a real response would carry, since the test never goes over HTTP.
- `availableOf` / `reservedOf`: read the `available` and `reserved` counters from the stock level via `countersOf`.
- `describe("the shop scenario's guarantees")`: calls `assertScenarioGuarantees('shop', subjects)` and expects it not to throw.
- `describe('each subject names a row that really has the property')`: per-subject checks on `product.*` guarantees (`softDeleted`, `inactive`, `offSale`, `outOfStock`, `barebones`, `inStock`, `rich`, `digital`, `lowStock`, `noWithdrawal`, `heavy`).
  - Catalogue-wide count checks: VAT classes (reduced, zero-rated, exempt), weighed products (more than 100), and at least 3 digital products.
  - Persona account states: unverified, banned (`active === false`), and pending-email (via `+pendingEmail`).
  - The file continues beyond the visible portion with further cases. The header comment mentions twenty-two cases in total.
- The imports also bring in many other models, services and seed constants (orders, payments, shipments, returns, users, audit logs, address book, reservations and stock movements). The response schemas imported are `CreateProduct201Response`, `CreateOrder201Response`, `GetUserById200Response`, `ListAuditEntries200Response` and `ListAddresses200Response`.

## Relationships
- `scenarios/index.ts`: supplies `buildScenario`, which does the one build.
- `scenarios/check.ts`: supplies `assertScenarioGuarantees`, which checks both directions (every declared guarantee has a subject, and no subject is left over).
- `scenarios/accounts.ts`: supplies the seed IDs (`SEED_ADMIN_ID`, `SEED_USER_ID`, etc.), `seedCredentials`, `SEED_PENDING_EMAIL_TARGET` and `SEED_TWO_FACTOR_BACKUP_CODES`.
- `scenarios/users.ts`: supplies `SEED_CUSTOMER_IDS`.
- `src/app.ts`: supplies `createApp`.
- `src/kernel/access/tenant.ts`: supplies `DEPLOYMENT_TENANT_ID`.
- `src/modules/access/index.ts`: supplies `accessService`. `src/modules/access/services/index.ts` is a graph neighbour, but its use is not visible in the shown portion.
- `src/modules/account/two-factor/backup-codes.ts`: supplies `hashBackupCode`.
- `src/modules/addresses/model.ts` and `src/modules/addresses/pii.ts`: supply `addressBookModel` and `decryptAddressItem`, which decrypts the PII fields of the stored address shape before it is checked against the contract's `Address`.
- `src/modules/audit-logs/model.ts`, `src/modules/delivery/model.ts` and `src/modules/inventory/model.ts`: supply `auditLogModel`, the fulfillment-order and shipment models, and the reservation, stock-level and stock-movement models.
- `src/modules/orders/index.ts`: supplies `orderService`.

## Notes
- Out of stock is asserted as `available === 0`, not `onHand === 0`, because the storefront reads the derived counter.
- Not every collection has a response schema. `scenarios/locales.ts` publishes a stored shape that no endpoint serves, so it is deliberately not parsed against a response schema. Addresses are the one stored shape that is checked, after decryption.
- The build runs once and every case reads the database it leaves behind. Rebuilding per test would take about a quarter of an hour.
- Per the file's header, a behaviour check belongs in `npm test`, not in a build step (`CLAUDE.md`).
