---
source: src/infrastructure/adapters/remote-image.ts
source_sha256: 68658f24ad731a7e82dd1a704b8cafd83da8295bced0772a033a53c372d2de66
context_sha256: 54927122c40ececee97528f24d21d3e0d59bcfc24cb3a116708574fc06378f00
generated_at: 2026-12-14T10:52:23.271482+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/remote-image.ts

## Purpose
Re-hosts a remote picture (e.g. a provider-supplied avatar): downloads it once, runs it through the same digest pipeline an upload uses, and returns the two local URLs to persist. No third-party URL is stored, so viewers' IPs are not sent to another host on each render. Failures reject; whether a missing picture matters is left to the caller.

## Key elements
- `rehostRemoteImage(remoteUrl)` — the only export. Resolves `undefined` when `remoteUrl` is falsy. Otherwise downloads the image and digests it, resolving to `DigestedImageUrls` (local image and thumbnail URLs).
- `download(rawUrl)` (internal) — GETs through `pinnedHttpsRequest`. It is HTTPS only, DNS is pinned to the validated address, and redirects are not followed (a 3xx counts as a failure). Any status other than 200 throws, and the body is read with `readCappedBytes`.
- `digestBytes(bytes)` (internal) — writes the bytes to a UUID-named `.img` file in the upload staging directory (created if missing). It then quarantines the file via `imageStore`, runs `digestQuarantinedImage`, and always removes the quarantined copy afterwards. If any step fails, it deletes the staged file and rethrows.
- `DOWNLOAD_TIMEOUT_MS` (5000) — one `AbortSignal.timeout` covers resolving, connecting and downloading.
- `MAX_DOWNLOAD_BYTES` (5 MiB) — hard cap on the body, the same as an upload's default.

## Relationships
- `src/infrastructure/adapters/pinned-https.ts` — supplies `pinnedHttpsRequest`, which does the guarded, DNS-pinned fetch.
- `src/infrastructure/http/read-capped-body.ts` — supplies `readCappedBytes`, which enforces the size cap.
- `src/infrastructure/http/middlewares/upload.ts` — supplies `uploadStagingPath()`, the staging directory. Remote images are staged in the same place as uploads.
- `src/infrastructure/adapters/image-store.ts` — supplies `imageStore`, whose quarantine and quarantine-removal methods handle the quarantine step.
- `src/infrastructure/adapters/image.worker.ts` — supplies `digestQuarantinedImage` and the `DigestedImageUrls` type, the same digest pipeline as an upload.
- `src/infrastructure/adapters/filesystem.ts` — supplies `deleteFile`, used to clean up the staged file on error.
- `src/modules/account/services/oauth.ts` — consumer of this module. Its integration test is `src/modules/account/tests/integration/oauth-link.test.ts`.
- `tests/unit/infrastructure/adapters/remote-image.test.ts` — unit tests for this module.

## Notes
- The quarantine key's stem is used as the owner salt passed to `digestQuarantinedImage`, matching the inline upload digest.
- The staged file is deleted only when an error occurs. On success the quarantined copy is removed in a `finally`.
- Errors are not swallowed. Callers must decide whether a failed re-host is fatal.
