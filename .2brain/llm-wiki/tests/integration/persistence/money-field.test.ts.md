---
source: tests/integration/persistence/money-field.test.ts
source_sha256: 8ea2b4fb5fdbce02569170315a3f6d12e0e9624125c3d484069282d251b0693e
context_sha256: d02e63f476e4b3f6aee2a22c9437e67f53f2511949c7cbfa11a595ea12b3d34b
generated_at: 2026-12-14T15:46:24.685016+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/money-field.test.ts

## Purpose
Integration tests for the money persistence plugin (`persistence/money-field`) run against a real database. They check things a mock cannot: that money is stored as a `Decimal128`, that every read path returns decimal text, that serialization pads to the currency's decimal places, that database `$sum` is exact, and that validators reject negative or non-finite amounts. A throwaway model carries the plugin, so the behavior under test belongs to the plugin and not to any domain module.

## Key elements
- `Probe` / `probeSchema`: a scratch schema with `currency` (default `'EUR'`), `amount` (required, non-negative), `refunded` (non-negative, default `'0'`), and nested `lines[].price` (required, negative allowed).
- `probeSchema.plugin(moneyPlugin)` and `applySerialization(probeSchema)`: the plugin is applied, and the returned `serialize` function is used to test the wire format of lean results and aggregate output.
- `probeModel`: the `MoneyProbe` model built from that schema.
- `stored(id)`: reads the raw document through `collection.findOne`, bypassing Mongoose.
- `describe('a money field')`:
  - The raw value has `_bsontype` `Decimal128` and reads back as text when hydrated.
  - Lean reads, lean `findOneAndUpdate` and `toJSON` all return strings.
  - `$sum` of `0.10` and `0.20` gives `0.30`, and `toMinorUnits` turns that into `30`.
  - Validation: a negative `amount` is rejected with a "non-negative" message that names the path (`amount must be`). `NaN` is rejected. A negative nested `price` is accepted. `Infinity` in a nested price is rejected.
- `describe('the canonical wire spelling')`:
  - A table test over EUR, JPY and KWD checks that `toJSON` and `serialize` pad a stored amount, a `$inc`-written value and a lean read to the currency's own decimal places (`19.90`, `1999`, `1.500`).
  - A summed total is serialized the same way a stored amount would be (`0.3` becomes `0.30`).

## Relationships
- `src/infrastructure/persistence/money-field.ts`: supplies `moneyPath` (schema type helper with `required`, `nonNegative` and `default` options) and `moneyPlugin`, the code under test.
- `src/infrastructure/persistence/serialize.ts`: supplies `applySerialization`, which sets up `toJSON` and produces the `serialize` function applied to lean and aggregate results.
- `src/domain-primitives/money.ts`: supplies `toMinorUnits`, used to check that an aggregated total converts to integer minor units.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to provide the real database connection (imported as `@tests/setup-test-db`).

## Notes
- `$inc` writes drop trailing zeros from the stored `Decimal128`. The padding tests depend on serialization restoring the currency's scale.
- `serialize` is called on a spread copy of the lean result (`{ ...lean }`), and for aggregates it is given an explicit `currency`.
- The negative-amount test checks the error message names the real path rather than a literal `{PATH}` token, since a function message cannot expand it.
