---
source: shared/contracts/spectral.asyncapi.names.yaml
source_sha256: fb3e34113f61d2f1912050066d728ca2f07a9bb5501716359a92da6774bf74f2
context_sha256: 354bfa1a486a1e0f1c8d4dde212b8c5f4c6bf894d6b9246b5f83289bb0400bf4
generated_at: 2026-12-19T10:49:22.040631+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/contracts/spectral.asyncapi.names.yaml

## Purpose
A standalone Spectral ruleset, run via `npm run lint:asyncapi:names`, that checks machine-read names in the bundled AsyncAPI contract are spelled in US English. It is the twin of the `names-in-us-english-*` rules in `spectral.yaml` (AIP-190, Zalando #103). Only names are checked. Prose is free.

## Key elements
- `names-in-us-english-channels`: checks the keys of `$.channels`.
- `names-in-us-english-messages`: checks keys of `$.channels[*].messages` and `$.components.messages`.
- `names-in-us-english-operations`: checks keys of `$.operations`.
- `names-in-us-english-schemas`: checks keys of `$.components.schemas`.
- `names-in-us-english-properties`: checks keys under any `$..properties`.
- `names-in-us-english-enum-values`: checks every value in `$..enum[*]`. This is the only rule that matches values rather than keys (`@key`).
- `&british` / `*british` YAML anchor: one shared `pattern` `notMatch` regex, case-insensitive. It flags `cancelled/cancelling/cancellable`, `catalogue`, `fulfil` (not followed by another `l`), `colour`, `behaviour`, `licence`, and `-ise/-ised/-ises/-ising/-isation` forms of a fixed stem list (organ, recogn, normal, serial, initial, author, synchron, categor, custom, minim, maxim, optim, sanit, summar, final, util, visual, local, standard).
- All rules have severity `error`.

## Relationships
- Targets the bundled output of the AsyncAPI contract (`asyncapi.root.yaml` is the root document). The `$.channels`, `$.operations` and `$.components` paths follow its structure.
- Does not use `spectral.modules.yaml`. It has no `extends`, so it adds nothing to that file's rules or to the parser's own rules. Those run separately in `lint:asyncapi`.

## Notes
- Detection is a blocklist of specific words and stems, not a general spell check. A British spelling not in the regex passes.
- Each rule needs its own `given`, but all share the one regex through the YAML anchor. Edit the `&british` definition once to change the word list for every rule.
- `spectral.yaml` has matching rules, so a change to the word list probably needs to be made in both places. This file does not enforce that.
