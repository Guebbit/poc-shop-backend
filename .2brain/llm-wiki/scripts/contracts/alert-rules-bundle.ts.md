---
source: scripts/contracts/alert-rules-bundle.ts
source_sha256: 2b7f43776945ddd5b352b5bb9b5c0a7735bcc22392972dbbcbc763e5d5137e77
context_sha256: 6c44484755d162561098b224da7573dc7f64d42626e5b592dcd728a136ee5300
generated_at: 2026-12-14T10:13:21.799554+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/alert-rules-bundle.ts

## Purpose
A `tsx` script, run via `npm run regenerate`, that produces the Prometheus alert-rules file and its test file in `docker/observability/`. Both are assembled from a root file plus one fragment per module. With `--check`, it asserts that the committed files are not stale instead of writing them.

## Key elements
- `OBSERVABILITY`: the `docker/observability` folder under `REPO_ROOT`. It holds both the root inputs and the generated outputs.
- `assembleAlertRules({ rulesRootFile, testsRootFile, modulesRoot })`: returns `{ rules, tests }`, the text of the two files. The inputs are:
  - `prometheus.alert-rules.root.yaml`
  - `prometheus.alert-rules.test.root.yaml`
  - `MODULES_ROOT`
- Two `writeOrCheck` calls, one per output:
  - `prometheus.alert-rules.yaml` gets `rules`.
  - `prometheus.alert-rules.test.yaml` gets `tests`.

  Both calls pass `'its fragments'` as the source description and `'npm run regenerate'` as the regenerate command.

## Relationships
- `./alert-rules-assembly`: provides `assembleAlertRules`, which does the actual assembly from the root files and module fragments.
- `./generated-file`: provides `writeOrCheck`, which writes each output or, in check mode, verifies it is up to date.
- `../modules-on-disk`: provides `REPO_ROOT` and `MODULES_ROOT`, which locate the output folder and the modules to scan.

## Notes
- The script has no function of its own. It assembles and writes at module top level, so importing it runs it.
- The `--check` flag is documented in the header comment. It is not parsed in this file, so presumably `writeOrCheck` handles it.
