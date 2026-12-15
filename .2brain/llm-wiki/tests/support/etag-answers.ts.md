---
source: tests/support/etag-answers.ts
source_sha256: 05ace72cec6d686aa768e607cfed12127dd518d4d396ec2889dcfd9a253e2510
context_sha256: 26cf7f0522be1f020bf4b4585c38d0e80daa73045662491160bed357c5bc4704
generated_at: 2026-12-14T16:00:29.293142+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/etag-answers.ts

## Purpose
Shared support for the two "ETag on every answer" contract suites. It defines the shape of a write ("door"), the edit each resource accepts, a `post` helper, and `taggedWrites`, which works out from the bundled OpenAPI contract which writes must carry an `ETag`. The shop suite and the core suite, which survives a strip of the shop modules, both use it.

## Key elements
- `Answered` (interface): what a write returned: `answer` (status and headers), the `resource` the tag belongs to, the `bearer` that wrote it, and an `edit` PATCH body to test the tag with.
- `Door` (interface): a write's test `name` plus `run()`, which performs it and resolves to an `Answered`.
- `EDITS`: admin PATCH bodies per resource family: user, product, order, note, subscription, language, account.
- `post(path, bearer, body?)`: POSTs with an `Authorization` header via `api()`. It sends no body at all when none is given, because a JSON content type would be refused with 415 on body-less actions.
- `taggedWrites(side)`: for `'core'` or `'shop'`, returns `{ versioned, writes }`.
  - `versioned` is the set of schema names that a GET hands out with an `ETag`, restricted to routes that `isVersionedRead` accepts.
  - `writes` are the non-GET, non-PUT, non-DELETE operations whose 2xx body is a versioned schema, minus `EXEMPT`, and whose owning module is on the requested side of the shop tier line.
- Internal helpers:
  - `FLAT_COPIES` maps a flat restated schema to its versioned original (`WebhookSubscriptionCreated` to `WebhookSubscription`, `Account` to `AccountView`).
  - `EXEMPT` lists intentionally untagged writes (currently `signup`).
  - `bodySchemaName`, `successStatus`, `isVersionedRead`, `answers` and `moduleOf` walk the spec.

## Relationships
- `@tests/spec-walk` (`tests/support/spec-walk.ts`) supplies `readSpec`, `listOperations` and `declaredResponseHeaders`, which are used to walk the contract.
- `@tests/http` (`tests/support/http.ts`) supplies `api()`, used by `post`.
- `scripts/docs/module-descriptor.ts` supplies `readAllModuleDescriptors` and `tierOf`, which classify each module's tier.
- `scripts/modules-on-disk.ts` supplies `MODULES_ROOT`, the directory the descriptors are read from.
- `tests/contract/etag-on-every-answer.test.ts` (shop doors: products, orders) and `tests/contract/etag-on-every-answer-core.test.ts` (core doors) are the consumers of these types, `EDITS`, `post` and `taggedWrites`.
- `tests/support/api.ts` is listed as a graph neighbor. This file does not import it directly.

## Notes
- A PUT answer is excluded from `writes` because it never carries a validator (RFC 9110 §9.3.4). DELETEs are excluded because they are not tagged.
- "Versioned read" means a path ending in a path parameter, or `/account`, whose PUT or PATCH references `IfMatchHeader`. Lists, dictionaries and addresses may send an `ETag` but are not edited under one.
- Sides are decided by the operation's `x-module` extension and that module's tier. `shop` means `tier:shop` modules, and `core` means every other installed module.
- `FLAT_COPIES` exists because some schemas restate a versioned resource's fields flat instead of using `$ref`, so the spec walk cannot link them to the original.
