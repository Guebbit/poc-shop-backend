---
source: src/infrastructure/persistence/external-key-query.ts
source_sha256: 6704500e914e5864f3d6bf22c75b9e5134a5428bea70059cfad28df0f7bf343a
context_sha256: d9bf7ee6bc257586982b0a30b38b1a65c87dd353185cd39fa625b46690740316
generated_at: 2026-12-19T11:04:21.096958+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/external-key-query.ts

## Purpose
Defines a shared Mongoose query option for lookups keyed by a value that an outsider supplied, such as a provider reference, an email or a federated identity. It turns on Mongoose's `sanitizeFilter` for those queries. This acts as a second line of defense against operator injection. For example, `{ "$ne": null }` in place of a string matches nothing instead of everything.

## Key elements
- `EXTERNAL_KEY_QUERY`: a constant `{ sanitizeFilter: true }` (`as const`). Pass it as the per-query option. With it, any nested object in the filter whose key starts with `$` is wrapped in `$eq`.

## Relationships
- `src/modules/payments/repository.ts` and `src/modules/users/repository.ts` are the graph neighbors. They are the likely consumers for provider-reference, email and federated-identity lookups. The file content does not show how they use it.

## Notes
- Zod validation at the edge is the primary guard. This option is only the second layer.
- It applies per query, not globally.
- A filter that deliberately carries its own `$` operators must wrap them with mongoose's `trusted()`. Otherwise they are neutralized too and stop working.
- Mongoose reference: https://mongoosejs.com/docs/api/query.html#Query.prototype.sanitizeFilter()
