---
source: tests/cross-cutting/mongo-version-pin.test.ts
<<<<<<< HEAD
source_sha256: 963eaacab057ac3d9ad753582e194ca2a45f800c664658ada9a3a4172923f10a
context_sha256: d77041d204eb8b97ac1dd8cedd06475c56150f39d49f1f3541168f88612e0ec0
generated_at: 2026-12-14T15:26:48.240815+00:00
=======
generated_at: 2026-12-19T06:29:35.134255+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/mongo-version-pin.test.ts

## Purpose
<<<<<<< HEAD
A guard test that keeps the `mongod` version run by the compose stacks and the Kubernetes base identical to the version the tests run. The test pin lives in `package.json` at `config.mongodbMemoryServer.version`. Dependabot cannot see that pin, so without this test a compose bump could pass CI while production runs a mongo version no test touched. A mongo patch PR therefore stays red until the pin moves in the same PR.

## Key elements
- `COMPOSE_FILES`: `compose.yaml` (shared base) and `compose.production.yaml`.
- `K8S_FILE`: `k8s/base/mongo.yaml`, a multi-document manifest holding a StatefulSet and an init Job.
- `mongoTags(file)`: parses a compose file with `yaml` (`maxAliasCount: 1000`). It selects services whose image matches `mongo:` and returns the tag between `:` and `@sha256`, or `''` if none is found.
- `isRecord(value)`: type guard for non-null, non-array objects.
- `containerImages(document)`: reads `spec.template.spec.containers[].image` from one parsed K8s document. It returns `[]` for documents without that path, such as a Service.
- `k8sMongoTags(file)`: uses `parseAllDocuments` over every document in the manifest and returns the tag of each mongo container image.
- `pin`: the version read from `package.json`.
- Test suite `compose MongoDB version`:
  - Compose tags are non-empty, so the comparison is not vacuous.
  - The K8s manifest yields exactly 2 mongo tags (StatefulSet and Job), which proves the parse reached both.
  - Every K8s mongo tag equals `pin`.
  - Every mongo tag in each compose file equals `pin` (`it.each`).

## Relationships
- Imports `REPO_ROOT` from `@tests/paths` (`tests/support/paths.ts`) and uses it to resolve every file path the test reads.
- Does not import application code.

## Notes
- The tag extraction regex expects an image of the form `mongo:<tag>@sha256...`. An image without a digest yields `''` and fails the equality check.
- The `maxAliasCount: 1000` override exists because production's shared YAML blocks are aliased by more services than the default limit of 100 allows.
- The compose and K8s tests only compare against `pin`. Only the compose-specific test checks that at least one image is found; the K8s test checks that exactly two are found.
=======
A guard test that keeps the `mongod` version run by the compose stacks and the Kubernetes base identical to the one the tests run. The test pin is `package.json` `config.mongodbMemoryServer.version`. Dependabot cannot see that pin, so a compose-only image bump would otherwise pass CI while production runs an untested version. A mongo patch PR stays red until the pin moves in the same PR.

## Key elements
- `COMPOSE_FILES`: `compose.yaml` and `compose.production.yaml`, the files that hold mongo images.
- `K8S_FILE`: `k8s/base/mongo.yaml`. It is one multi-document file holding a StatefulSet and an init Job.
- `mongoTags(file)`: parses a compose file with `yaml`. It uses `maxAliasCount: 1000` because production's shared blocks are aliased more than the default 100 times. It keeps services whose image matches `mongo:` and returns each tag, which is the text between `:` and `@sha256`.
- `containerImages(document)`: reads `spec.template.spec.containers[].image` from one parsed Kubernetes document. It returns an empty list for documents without that path, such as a Service.
- `k8sMongoTags(file)`: runs `parseAllDocuments` over the manifest and collects the tags of mongo container images.
- `isRecord`: a type guard for non-null, non-array objects.
- `pin`: the version read from `package.json`.
- Test suite `compose MongoDB version`:
  - It checks that at least one compose mongo tag is found.
  - It checks that the Kubernetes manifest yields exactly 2 mongo tags, which proves both documents were parsed.
  - It checks that every Kubernetes tag equals `pin`.
  - It checks, per compose file via `it.each`, that every mongo tag equals `pin`.

## Relationships
- Imports `REPO_ROOT` from `@tests/paths`, which is `tests/support/paths.ts`. All file paths it reads (the compose files, the Kubernetes manifest and `package.json`) are resolved against it.

## Notes
- A tag that fails the `:tag@` regex becomes `''` and fails the equality check. Image references therefore need a digest (`@sha256`) for the tag to be extracted.
- Only images matching `(^|/)mongo:` are checked.
- The compose test only requires at least one mongo tag across both files. A single file with no mongo image would pass its own `it.each` check trivially.
>>>>>>> core
