---
source: src/modules/payments/tests/unit/webhook-money.test.ts
source_sha256: 7cab9c0c2e1a8eb8044cbf2ffff4b76b4b51ce9f421e66045c115d5ccd281c3b
context_sha256: 99cf18094b42cc40640014f5f922405461f50a3b27b8b9078d0b7d8ea5b8cb6f
generated_at: 2026-12-14T13:48:29.247989+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/unit/webhook-money.test.ts

## Purpose
A unit test that enforces a contract on the public webhook payloads. Money amounts must travel as decimal strings, not JSON numbers, so a subscriber's float arithmetic can't round them. The test reads the bundled public AsyncAPI contract, because that is what subscribers are promised. It doesn't inspect runtime code.

## Key elements
- `payloads()`: Reads and parses the bundled public AsyncAPI YAML file, located under `REPO_ROOT`. It returns `[name, properties]` pairs for every schema in `components.schemas` whose name ends in `Payload`. A schema with no `properties` yields `{}`.
- `describe('the money in a webhook payload')` / `it('travels as a decimal string, never a number')`:
  - Collects every property named `amount` or `refundAmount` across all payload schemas.
  - Asserts that each one's `$ref` is exactly `#/components/schemas/NonNegativeDecimalAmount`.
  - Asserts that at least one money field was found. This canary stops the test passing vacuously if the bundle loses its money fields.

## Relationships
- Imports `REPO_ROOT` from `scripts/modules-on-disk` and uses it to locate the bundled AsyncAPI file at the repo root.
- Uses `yaml` for parsing and `node:fs` / `node:path` for reading the file.

## Notes
- Payload schemas are found by the `Payload` name suffix, so a payload schema that doesn't follow that naming is not checked.
- Only the field names `amount` and `refundAmount` are checked. A new money field with a different name needs to be added to the filter.
- The test checks the `$ref` string only. It doesn't resolve `NonNegativeDecimalAmount` or check that it is a string type.
