---
source: scripts/db/sync-media.ts
source_sha256: df8f27c5698581318ae4c6c6c29ee8aa42442a9a354b9accc464d958caf10031
context_sha256: 5693094d3d4fe076b9a6fa0afca69320db8f17868375578b7e2f61fe9ecd729d
generated_at: 2026-12-14T10:21:10.107297+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/db/sync-media.ts

## Purpose
A deploy-time setup script (`npm run db:sync-media`) that prepares the media bucket to serve images. It enables the bucket's website endpoint and uploads the committed fixture images from `public/images/seed/` and `public/images/system/`. These ship inside the app image, but with `NODE_MEDIA_DRIVER=s3` `/images/*` is served from the bucket, so a fresh bucket would return 404 for seeded products and the pending placeholder. It is meant to run before `app` starts: compose's `setup` service, `k8s/base/setup.yaml`, and the development stack's `db:bootstrap`.

## Key elements
- `main()`: the script body.
  - It calls `mediaSettings()`. If that returns nothing (local driver), it logs that there is nothing to do and returns.
  - Otherwise it creates an S3 client, calls `serveBucketAsWebsite`, then calls `syncFixtureImages` with the bucket and `imageConfig().NODE_PUBLIC_PATH`.
  - It then logs how many fixtures were uploaded and how many were already there.
- The final `void runScript(undefined, main, () => Promise.resolve())` call runs `main` through the shared script wrapper.

## Relationships
- `scripts/run-script.ts`: provides `runScript`, which runs `main`. Per the file's own comment, `runScript` never rejects.
- `src/infrastructure/config/dotenv.ts`: imported for its side effect, loading environment config before anything else.
- `src/infrastructure/adapters/media-bucket.ts`: supplies `serveBucketAsWebsite` and `syncFixtureImages`, which do the bucket work.
- `src/infrastructure/adapters/image-store.ts`: supplies `mediaSettings` (driver and bucket settings) and `createS3Client`.
- `src/infrastructure/adapters/config.ts`: supplies `imageConfig()`, used for `NODE_PUBLIC_PATH`.
- `src/infrastructure/adapters/logger.ts`: supplies `logger`, used for the status messages.

## Notes
- It is idempotent: uploads only what the bucket lacks, so a second run only checks.
- The cleanup passed to `runScript` is a no-op because the script opens no database or cache.
- It is not a `docker/crontab` job (see `run-script.ts`).
- The `no-floating-promises` ESLint rule is disabled on the `runScript` call because `runScript` never rejects; failure is reported via `process.exitCode`.
- See `docs/understand/image-processing.md#where-the-code-lives` for background.
