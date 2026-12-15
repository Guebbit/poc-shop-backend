---
source: src/modules/webhooks/tests/contract/schema-drift.contract.test.ts
generated_at: 2026-12-14T14:58:14.765755+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/contract/schema-drift.contract.test.ts

## Purpose
A contract test that keeps two hand-maintained OpenAPI schemas, `WebhookSubscription` and `WebhookSubscriptionCreated`, in sync. `WebhookSubscriptionCreated` restates `WebhookSubscription`'s properties flat instead of composing them with `allOf`. Two sibling schemas that each declare `additionalProperties: false` can't be composed, and the orval-generated Zod schemas used as the judge in this repo's contract tests can't compose them either. Nothing else enforces that the two property lists match, so this test does.

## Key elements
- `CREATED_ONLY_FIELDS`: a `Set` of the only fields `WebhookSubscriptionCreated` may add beyond `WebhookSubscription`: `secret` and `newSecret`.
- `ObjectSchema`: a minimal interface covering only what the check reads, `properties` and an optional `required` list.
- `spec`: the webhooks module's own OpenAPI fragment (`openapi.yaml`, two directories above this file), read with `readFileSync` and parsed with `yaml`. The test deliberately does not read the generated root bundle.
- `subscription` and `created`: the `WebhookSubscription` and `WebhookSubscriptionCreated` entries from `components.schemas`.
- Three `it` checks in the `describe('WebhookSubscriptionCreated mirrors WebhookSubscription')` block:
  - `created` has every `subscription` property.
  - `created` has no property outside `subscription` and `CREATED_ONLY_FIELDS`.
  - The `required` lists of both schemas are equal as sets, so order doesn't matter.

## Relationships
No graph neighbors. The file imports no project code. It only reads the module's `openapi.yaml` from disk at runtime, using `__dirname`.

## Notes
- If a field is added to `WebhookSubscription`, the same field must be added to `WebhookSubscriptionCreated` in the YAML, or the first check fails.
- A new secret-reveal field on `WebhookSubscriptionCreated` has to be added to `CREATED_ONLY_FIELDS`, or the second check fails.
- The required-list check compares `created.required` against `subscription.required` directly. It does not add the secret fields to the expected set.
- The test uses `describe`/`it`/`expect` as globals (no imports).
