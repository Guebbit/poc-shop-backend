---
source: tests/cross-cutting/mongo-version-pin.test.ts
source_sha256: 963eaacab057ac3d9ad753582e194ca2a45f800c664658ada9a3a4172923f10a
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-19T12:33:07.907158+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/mongo-version-pin.test.ts

## Purpose
A guard test that keeps the `mongod` version run by the compose stacks and the Kubernetes base identical to the version the tests use. The test pin is `config.mongodbMemoryServer.version` in `package.json`. Dependabot can't see that pin, so a compose-only image bump would otherwise pass CI while production runs an untested version. A mongo patch PR stays red until the pin moves in the same PR.

## Key elements
- `COMPOSE_FILES`: `compose.yaml` and `compose.production.yaml`, the files that hold mongo images.
- `K8S_FILE`: `k8s/base/mongo.yaml`, a multi-document manifest with a StatefulSet and an init Job.
- `mongoTags(file)`: parses a compose file with `yaml`, using `maxAliasCount: 1000` because production's shared blocks are aliased more than 100 times. It keeps services whose image matches `mongo:` and returns each version tag, which is the part between `:` and `@sha256`.
- `isRecord` and `containerImages`: safely walk `spec.template.spec.containers[].image` in one parsed Kubernetes document. They return nothing for documents without that path, such as a Service.
- `k8sMongoTags(file)`: uses `parseAllDocuments` to collect the mongo container tags across all documents in the manifest.
- `pin`: the version string read from `package.json`.
- Test suite `compose MongoDB version`:
  - at least one compose mongo image is found;
  - exactly 2 mongo containers are found in the k8s manifest, which proves both documents were parsed;
  - every k8s tag equals `pin`;
  - for each compose file (`it.each`), every mongo tag equals `pin`.

## Relationships
- Imports `REPO_ROOT` from `@tests/paths` (`tests/support/paths.ts`), which it uses to resolve every file it reads.

## Notes
- Tags are extracted with `/:([^@]+)@/`, so images must use the `mongo:<tag>@sha256:...` form. An image without a digest yields an empty string and fails the comparison.
- The image filter `/(?:^|\/)mongo:/` matches `mongo:` at the start of the string or after a `/`, so registry-prefixed images are included.
- `describe`, `it` and `expect` are used as globals, with no import from a test framework.
