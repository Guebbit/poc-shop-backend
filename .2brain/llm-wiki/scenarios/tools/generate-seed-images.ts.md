---
source: scenarios/tools/generate-seed-images.ts
generated_at: 2026-12-15T05:54:29.629528+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/tools/generate-seed-images.ts

## Purpose
A one-off CLI tool (`npm run tool -- scenario:images`) that generates the demo catalogue's images. For each product and user role it downloads a seeded photo from Lorem Picsum. It then runs the photo through the same digest and thumbnail pipeline that real uploads use. The results go into `public/images/seed/`, and two generated JSON manifests record the resulting URLs. It is not part of `regenerate`, because it needs the network and produces binary output that should be reviewed before commit.

## Key elements
- `SEED_ROOT` / `THUMBS_ROOT`: `public/images/seed` and `public/images/seed/thumbs/v1`. Both sit inside the directory `.gitignore` already commits.
- `ImageEntry`: the `{ imageUrl, thumbnailUrl }` pair stored per role in a manifest.
- `PRODUCT_ROLES`: five named product roles (`dogFoodStandard`, `heaterSoftDeleted`, `scratchPostOutOfStock`, `dogBedPremium`, `bundleInactive`) plus `FILLER_IMAGE_ROLE_KEYS`. `barebones` is deliberately left out because it has no image.
- `USER_ROLES`: `root` and `customer`.
- `fetchSourcePhoto(picsumSeed)`: fetches an 800×600 photo from `picsum.photos/seed/<seed>/800/600` and throws on a non-OK response.
- `randomName(extension)`: 16 random bytes as hex plus an extension, matching the upload naming convention.
- `generateOne(manifestKey, picsumSeed)`: downloads the photo, then calls `digestImage(source, 'image/jpeg')` and `thumbnailImage(source)`. It writes a `.jpg` original and a `.webp` thumbnail and returns the `ImageEntry`.
- `removeStale(directory, extension, keep)`: deletes non-recursively every file with the given extension that this run did not write.
- `writeManifest(relativePath, manifest)`: writes JSON indented with four spaces and a trailing newline.
- `main()`: creates the directories and generates product images with seed `product-<role>` and user images with seed `user-<role>`. It then sweeps stale `.jpg` and `.webp` files, writes the two generated manifests (`products-images.generated.json` and `users-images.generated.json` under `scenarios/`), and logs a summary. Failures print the stack and set `process.exitCode = 1`.

## Relationships
- `@infrastructure/adapters/image` (`src/infrastructure/adapters/image.ts`): supplies `digestImage` and `thumbnailImage`, so seed images are processed like production uploads.
- `@scenarios/products-filler` (`scenarios/products-filler.ts`): supplies `FILLER_IMAGE_ROLE_KEYS`, the fixed pool of filler roles that get images. Per the file's header comment, it also reads the generated manifests.
- `@infrastructure/config/dotenv` (`src/infrastructure/config/dotenv.ts`): imported for its side effect of loading environment config. The image pipeline reads settings such as `NODE_IMAGE_MAX_DIMENSION` from it.

## Notes
- Each run overwrites both manifests and deletes any `*.jpg` in `seed/` and any `*.webp` in `thumbs/v1/` that the role lists no longer name. `README.md` and nested directories are left alone.
- Output filenames are random on every run, so re-running changes the filenames and manifests even though the Picsum seeds pin the same source photos.
- The Picsum seed is namespaced (`product-` or `user-`) so a product role and a user role with the same name never fetch the same photo.
- The source photos are 800×600 because `digestImage` never upscales. A larger download would be wasted.
- Thumbnails are written to `seed/thumbs/v1/`, not the runtime `images/thumbs/v1/`, so no `.gitignore` edit is needed.
- Photos are downloaded one at a time, in sequence.
