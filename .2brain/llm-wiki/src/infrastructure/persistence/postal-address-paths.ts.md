---
source: src/infrastructure/persistence/postal-address-paths.ts
source_sha256: 525f659ab86fdda38aabdda8cc268c9fe31f59fcad579a862fed03c7748c452b
context_sha256: 5612ae2b1ab021cb940b93c6e37e81ee5b4b5d9c565206054be19ee722526368
generated_at: 2026-12-14T11:12:43.725038+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/postal-address-paths.ts

## Purpose
Defines the single Mongoose path definition for a stored postal address (six fields). Every schema that embeds an address uses it: the address book, an order's two addresses, and a shipment's destination. It keeps those schemas from drifting apart.

## Key elements
- `postalAddressPaths`: a plain object with one entry per address field.
  - `fullName`, `street`, `city`, `zip` and `country` are `{ type: String, required: true }`.
  - `phone` is `{ type: String }` and optional. The comment calls it the carrier's fallback.
  - The object can be spread into a schema definition or passed whole to `new Schema(...)`.
  - It is declared `satisfies Record<PostalAddressField, SchemaDefinitionProperty>`.

## Relationships
- `src/domain-primitives/postal-address.ts` supplies the `PostalAddressField` type (imported as a type only). The `satisfies` clause is keyed on it.
- `src/modules/addresses/model.ts`, `src/modules/delivery/model.ts` and `src/modules/orders/model.ts` are the embedding schemas named in the module doc: the address book, a shipment's destination and an order's two addresses. They consume `postalAddressPaths`.

## Notes
- **Compile-time sync:** if a field is added to the primitive's field list but not here, `tsc` fails. This also stops Mongoose's strict mode from silently dropping the field in a copy that was missed.
- **Invoice buyer is separate:** the invoice buyer uses its own five-field projection (`PARTY_FIELDS` in `src/modules/invoicing/pii.ts`) and deliberately does not use this definition. A new address field needs its own invoicing decision (VAT Directive Art. 226, "full address").
- **Invoice seller is separate:** the seller is the operator's identity, a different concept from a postal address.
