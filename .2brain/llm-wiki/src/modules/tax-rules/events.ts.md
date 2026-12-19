---
source: src/modules/tax-rules/events.ts
source_sha256: 8affc10c9a5e3b77c4113cec06c051a3a6caeb965af7b9256afaac23148b79d8
context_sha256: 3c97420d7506e8aee383807c79461ffe310fd90d6cfe6ae0329698bb417e9129
generated_at: 2026-12-19T12:18:20.785968+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/events.ts

## Purpose
Declares the domain event names that the tax-rules module emits. The module header says the events are declared in `./asyncapi.domain-events.yaml`. The file exists so emitters and listeners import one shared constant instead of repeating string literals.

## Key elements
- `TAX_RATE_ADDED` is a constant with the value `'tax_rate.added'`. It uses `satisfies DomainEventName`, so the compiler checks the value against the kernel's event-name type.

## Relationships
- `src/kernel/events.ts` provides the `DomainEventName` type, which this file imports as a type only. The type constrains the constants declared here.
- `src/modules/tax-rules/index.ts` and `src/modules/tax-rules/services/entries.ts` are graph neighbors of this file. The file's content doesn't show how they use it, but its doc comment says emitters and listeners share the constant.

## Notes
- `satisfies` checks the value without widening it. `TAX_RATE_ADDED` keeps its literal type `'tax_rate.added'` and isn't widened to `DomainEventName` or `string`.
- Per the module header, the YAML file is the source for the event declarations. A new event needs a constant here that matches its YAML entry, and `satisfies DomainEventName` checks it against the kernel type.
