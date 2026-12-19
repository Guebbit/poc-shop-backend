---
source: scripts/db/sync-media.ts
source_sha256: df8f27c5698581318ae4c6c6c29ee8aa42442a9a354b9accc464d958caf10031
context_sha256: 65193fd6913e02e5c2a54554fbe7b3d4eb12ffe09b3d8cc6dde6e36ea92446f3
generated_at: 2026-12-19T10:41:27.584320+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/db/sync-media.ts

## Purpose
A deploy-time setup script (`npm run db:sync-media`) that makes the media bucket ready to serve. It enables the bucket's website endpoint and uploads the committed fixture images (`public/images/seed/` and `public/images/system/`) that the bucket lacks. These images ship inside the app image, but when `NODE_MEDIA_DRIVER=s3` `/images/*` is served from the bucket. A fresh bucket would therefore return 404 for seeded products and the pending placeholder. A second run only checks. It must run before `app` starts.

## Key elements
- `main()` is the only function. It reads the media settings, and if the driver is local it logs that there is nothing to do and returns. Otherwise it does the following:
  1. Creates an S3 client.
  2. Calls `serveBucketAsWebsite` to turn on the bucket's website endpoint.
  3. Calls `syncFixtureImages` with the bucket and `NODE_PUBLIC_PATH`.
  4. Logs how many fixtures were uploaded and how many were already there.
- The module's last statement calls `runScript(undefined, main, () => Promise.resolve())`.

## Relationships
- `@infrastructure/config/dotenv` is imported for its side effect of loading environment config.
- `media-bucket` supplies `serveBucketAsWebsite` and `syncFixtureImages`, which do the actual bucket work.
- `image-store` supplies `mediaSettings()`, which returns a falsy value for the local driver, and `createS3Client`.
- `config` supplies `imageConfig().NODE_PUBLIC_PATH`, the root path for the fixture images.
- `logger` is used for the progress and result messages.
- `scripts/run-script.ts` supplies `runScript`, which wraps `main`.
- `k8s/base/setup.yaml` runs this script before `app` starts. The header names it, along with compose's `setup` service and the development stack's `db:bootstrap`, as the places that run it.
- `k8s/base/media.yaml` is a graph neighbor, but the file doesn't reference it directly.

## Notes
- `runScript` is called with `undefined` in place of a resource, and with a no-op cleanup. The script opens no database or cache, so nothing needs closing.
- It is not a `docker/crontab` job.
- The `void` call carries an ESLint disable for `no-floating-promises`, because `runScript` never rejects (failure is reported via `process.exitCode`).
- The script is safe to re-run.
