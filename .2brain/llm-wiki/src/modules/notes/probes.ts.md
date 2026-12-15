---
source: src/modules/notes/probes.ts
source_sha256: 7089dd8de62a18e90fa3b09f9114d7412dd322129bb4ab068ac3299af6f8a198
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T13:01:18.926398+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/probes.ts

## Purpose
Declares the notes module's probe collection: requests that the module's API contract cannot describe, which the generated API client collection runs as probes. Per the file's header, `scripts/contracts/client-collections-bundle.ts` owns the definition of a probe, and the file can be deleted once every refusal the module has is reachable from its contract. The header also points to `scripts/contracts/fragments.ts` for background on what a fragment contains.

## Key elements
- `probes: Probe[]`: the exported collection, typed with `Probe` from `@guebbit/openapi-runnable-collections`. Each entry has `name`, `why`, `method`, `path`, and optionally `auth` and `body`. It contains three probes:
  - **Read a missing note, no credentials**: `GET /notes/000000000000000000000000`. The anonymous read answers 404 for an id nobody holds, exactly as it does for someone else's draft, so a stranger can't tell the two apart.
  - **Publish a missing note**: `POST /notes/000000000000000000000000/publish` with `auth: 'bearer'`. It expects 404, not 409, because the door checks that the caller may edit the note before it checks whether the move is legal.
  - **Edit with a malformed id**: `PATCH /notes/not-an-object-id` with `auth: 'bearer'` and body `{ title: 'x' }`. It expects 404, the same answer as an absent id.

## Relationships
No graph neighbors. The file only imports the `Probe` type from `@guebbit/openapi-runnable-collections`. The header says the generated API client collection consumes it.

## Notes
- Each probe's `why` field records the reason for the expected refusal. The expected status codes (404, 404, 404) appear only in those `why` text strings, not as separate fields.
- Two probes use the all-zero 24-character id `000000000000000000000000`, a well-formed ObjectId-shaped id that is assumed to match no note.
- The malformed-id case exists because `Id` is a plain string in the contract. The Mongo-shaped check lives in the controller, so the contract can't express it.
