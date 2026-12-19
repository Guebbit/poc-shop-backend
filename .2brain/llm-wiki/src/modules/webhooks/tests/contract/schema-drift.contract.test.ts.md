---
source: src/modules/webhooks/tests/contract/schema-drift.contract.test.ts
generated_at: 2026-12-19T12:27:00.350623+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/tests/contract/schema-drift.contract.test.ts

## Purpose
A contract test that guards against drift between two hand-maintained OpenAPI schemas in the webhooks module: `WebhookSubscription` and `WebhookSubscriptionCreated`. `WebhookSubscriptionCreated` restates the subscription's properties flat instead of composing them with `allOf`. Two sibling schemas that each declare `additionalProperties: false` are a JSON Schema trap, and the orval-generated Zod schemas that act as the judge in this repo's contract tests can't compose two closed siblings either. Nothing else keeps the two property lists in sync, so this test does.

## Key elements
- `CREATED_ONLY_FIELDS`: a `Set` of the fields `WebhookSubscriptionCreated` may add beyond `WebhookSubscription`. These are `secret` and `newSecret`.
- `ObjectSchema`: a minimal interface for the part of a schema the check reads. It has `properties` and an optional `required` list.
- `spec`: the webhooks module's own `openapi.yaml` fragment, resolved two directories up from the test (`../../openapi.yaml`). It is read synchronously and parsed with `yaml`, not taken from the generated root bundle.
- `subscription` and `created`: the `WebhookSubscription` and `WebhookSubscriptionCreated` schemas, taken from `components.schemas`.
- The `describe` block "WebhookSubscriptionCreated mirrors WebhookSubscription" has three tests:
  - **Missing properties:** every `WebhookSubscription` property must also exist on `WebhookSubscriptionCreated`.
  - **Unexpected properties:** `WebhookSubscriptionCreated` may have no property beyond those in `WebhookSubscription` plus `CREATED_ONLY_FIELDS`.
  - **Required lists:** the `required` lists of the two schemas must be equal as sets.

## Relationships
No dependency-graph neighbors. The file is self-contained and imports only `node:fs`, `node:path` and `yaml`.

## Notes
- The test fails when `WebhookSubscription` gains, loses or renames a field that `WebhookSubscriptionCreated` doesn't mirror. A new field that only the created response should carry must be added to `CREATED_ONLY_FIELDS`.
- The required-list check is order-insensitive because it compares sets.
- The header comment points to the `WebhookSubscriptionCreated` comment in the module's `openapi.yaml` for a fuller explanation of the `allOf` trap.
- `unevaluatedProperties` is noted as an alternative that would avoid the restatement. It is not used because the Zod schemas can't handle it.
