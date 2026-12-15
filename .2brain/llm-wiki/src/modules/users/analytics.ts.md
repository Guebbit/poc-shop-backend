---
source: src/modules/users/analytics.ts
source_sha256: d3001f7586069c8b52b90a5e91000e61615b372dc144072d020bd064b49deb0b
context_sha256: b7fcc4a83b9a267ba8aea9b94b3baafb0ae620fdaa3760d840d8389697452ffe
generated_at: 2026-12-14T14:32:22.453909+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/analytics.ts

## Purpose
Declares the analytics event names the users module emits for administrative account lifecycle actions. It is the admin-facing counterpart to the `account` module's self-signup `USER_SIGNED_UP` event. Events are sent as the acting admin, not the subject user, because an event about another person belongs to the actor.

## Key elements
- `usersAnalyticsEvents`: a `const` object mapping intent keys to event-name strings:
  - `USER_CREATED` → `'user_created'`
  - `USER_DEACTIVATED` → `'user_deactivated'`. It is a product event as well as an administrative one, since a churn dashboard counts it and a plain "updated" signal would hide it.
- Module augmentation of `@infrastructure/observability/analytics`: adds a `users` entry to `AnalyticsEventMap`, typed as the union of this object's values. This registers the names in the analytics port's app-wide event-name union.

## Relationships
- `src/modules/users/services/create.ts` and `src/modules/users/services/activation.ts` are neighbors in the dependency graph. They are the likely emitters of `USER_CREATED` and `USER_DEACTIVATED`, but the file itself doesn't show which uses which.
- `src/modules/users/tests/integration/service.test.ts` is a related test neighbor.

## Notes
- The file has no runtime behavior beyond the constants. The type registration is what lets the analytics port accept these names.
- Adding an event means adding a key here. The union type updates automatically because it is derived from the object.
- The registration approach mirrors how `./audit.ts` declares audit actions, and naming conventions are documented in `docs/understand/analytics.md#naming`.
