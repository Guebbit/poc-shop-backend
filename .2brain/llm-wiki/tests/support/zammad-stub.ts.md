---
source: tests/support/zammad-stub.ts
source_sha256: a6e73a4e2331aa01b736bc5743508717aaf34d2381a025a4c4825ed6d35a8d45
context_sha256: 09055db826ff438bd50ef0f4ac952d0965ef52118d04339362ff1fcbc4bcad44
generated_at: 2026-12-14T16:08:18.023550+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/zammad-stub.ts

## Purpose
A local HTTP stand-in for Zammad, used in tests of the Zammad adapter. It listens on `127.0.0.1`, speaks only the few endpoints the adapter calls, records what it receives, and can misbehave the way a real Zammad might (refuse, return 5xx, create a ticket and lose the answer). Whether the real Zammad agrees with this model is checked by the separate contract suite in `src/modules/zammad/tests/real-zammad/`.

## Key elements
- `startZammadStub(options?)`: starts the listener and resolves to a `ZammadStub`. `fieldsExist: false` simulates a Zammad that `zammad:setup` never ran against, so it has no custom ticket fields and drops `request_ref`.
- `ZammadStub` interface: the handle tests use.
  - **State:** `url` (for `NODE_ZAMMAD_URL`), `token`, `requests` (recorded calls), `tickets`, `users`, `privacyTasks`, `roles`, `groups`, `attributes`, `settings`. Seeded data includes an "App integration" role with no group access, groups `Support` and `Billing`, a `request_ref` attribute, and the `ticket_last_contact_behaviour` setting.
  - **Seeding:** `addUser`, `addTicket` (with articles and attachments).
  - **Failure injection:** `misbehave(...)` (one-shot `refuse` or `lose-answer` on ticket create), `refuseAll(status)`, `recover()`, `refusePrivacyTasks(status)`, `refuseNextClose(status)`, `refuseClosedCreate()`, `goDown()` (503 on everything), `ignoreRoleWrites()`, `holdAddress(email, customerId)` (a profile sync to it gets a 422), `searchQuirks({ignoreConditions, ignorePaging})`.
  - **Hooks and control:** `onCreate(hook)` runs during a create, for the erasure race. `privacyTaskOutcome(state)` and `finishTasks(state)` control data-privacy task completion. `migrations()` counts pending-migration calls. `stop()` closes the listener.
- Exported types: `RecordedRequest` (method, path, parsed body, `Authorization`, `X-Zammad-Suppress-Notifications`), `StubTicket`, `StubArticle`, `StubArticleInput`, `StubAttachment`, `StubUser`, `StubRole`, `StubGroup`, `StubPrivacyTask`.
- Internal helpers: `readBody` (parses the JSON body) and `answer` (writes a JSON response). Inside `startZammadStub`, `customerOf` creates customers on first sight from a `guess:<email>` `customer_id`, and `makeArticle` fills defaults for an article.

## Relationships
The neighbor list is dependency-graph data, and the visible part of this file imports only `node:http` and `node:net`. The neighbors are therefore likely consumers of this stub, not things it imports. That is an inference from the graph, not something visible in the file. This includes `src/modules/zammad/tests/harness.ts`, `tests/integration/zammad-erasure.test.ts` (the erasure race and privacy-task features fit it), and the other contract and integration tests listed.

## Notes
- The default privacy-task outcome is `completed`, which deletes the target customer or ticket immediately. Use `in process` plus `finishTasks` to test pending behaviour.
- `misbehave` entries are consumed one per ticket create. `refuseAll` persists until `recover()`, and `goDown()` has no recovery method in the visible interface.
- The token is the constant `stub-zammad-token`.
- `last_contact_customer_at`, when unset, mirrors `last_contact_at`, which models `based_on_customer_reaction`.
- The stub models only what the adapter relies on, so passing here does not prove the real Zammad behaves the same way.
