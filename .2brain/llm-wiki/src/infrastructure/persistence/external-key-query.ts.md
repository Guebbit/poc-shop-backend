---
source: src/infrastructure/persistence/external-key-query.ts
source_sha256: 6704500e914e5864f3d6bf22c75b9e5134a5428bea70059cfad28df0f7bf343a
context_sha256: 02036af8996bc2339a0badd1ea11aaab0a78ac9161bcf20fe675a0f5a8ce8d78
generated_at: 2026-12-14T11:11:36.862953+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/persistence/external-key-query.ts

## Purpose
Defines a single shared Mongoose query option for lookups keyed by a value an outsider supplied (a provider reference, an email, or a federated identity). It acts as a second line of defence against NoSQL operator injection. Zod validation at the edge remains the primary guard.

## Key elements
- `EXTERNAL_KEY_QUERY` — a `{ sanitizeFilter: true } as const` object, meant to be passed as a per-query option. With `sanitizeFilter` on, any nested object in the filter whose key starts with `$` is wrapped in `$eq`. A payload such as `{ "$ne": null }` standing where a string belongs then matches nothing instead of everything.

## Relationships
- `src/modules/payments/repository.ts` and `src/modules/users/repository.ts` are the neighbors in the dependency graph. They are the likely consumers, since they do lookups by provider reference, email and federated identity. The file content itself does not show how they use it.
- `docs/understand/defences/injection.md` is the related documentation on injection defences. This option is one such defence.

## Notes
- The option is per query, not global. Apply it only to queries keyed by external input.
- A filter that carries its own legitimate `$` operators must wrap them with `trusted()` from mongoose. Otherwise `sanitizeFilter` neutralises them too and they stop working.
- This option does not replace edge validation. The source describes it as the second guard, with Zod as the main one.
