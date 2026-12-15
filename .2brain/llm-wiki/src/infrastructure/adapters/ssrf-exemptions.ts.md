---
source: src/infrastructure/adapters/ssrf-exemptions.ts
source_sha256: 2a3334d6155c6c02ba3ac8cf439f4c7ea49857a5e852c49b978dfcae75bf275a
context_sha256: b8c074296da558b51e3d5b93529f86e2d22f48dcf474db3acf3621109d3679cc
generated_at: 2026-12-14T10:52:49.358207+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/ssrf-exemptions.ts

## Purpose
Holds a process-wide registry of origins that the SSRF guard (`./ssrf-guard`) allows to resolve to a private address. The registry is empty in production, since nothing in `src/` registers an origin. A development or demo process, or a test, can register its own sink before the application loads. The file has no imports, so doubles and the jest setup can register an origin without loading the guard and its DNS imports before a test's own DNS mock is in place.

## Key elements
- `exemptOrigins` (module-private): a `Set<string>` of exempt origins in `https://host:port` form.
- `registerSsrfExemptOrigin(origin)`: adds an origin, written as `URL.origin` writes it (e.g. `https://127.0.0.1:3070`). It relaxes only the address check for that origin.
- `clearSsrfExemptOrigins()`: empties the set. It is a test seam, so a suite that registers an origin should clear it afterwards.
- `isSsrfExemptOrigin(origin)`: returns whether the origin was registered.

## Relationships
- `ssrf-guard.ts` is the consumer of the registry. The file's own docs say the guard lets exempt origins resolve to a private address.
- Several neighbors register or clear exemptions to point at local sinks and receivers. These are `scenarios/support/doubles/webhook-sink.ts` and `tests/support/webhook-receiver.ts`, plus the SSRF unit, fuzz, conformance and webhook contract, fuzz and seed tests listed as neighbors. This page does not describe the specifics of each.

## Notes
- The exemption is per origin (host and port), not per host. A sink on `:3070` does not open the other ports of that machine.
- An exemption relaxes only the address check. The `https:` rule, credentials, parsing and DNS resolution still run in full.
- The registry is mutable module state. Tests that register an origin should call `clearSsrfExemptOrigins()` to restore it.
