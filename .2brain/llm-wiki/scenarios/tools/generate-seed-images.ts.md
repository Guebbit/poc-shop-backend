---
source: scenarios/tools/generate-seed-images.ts
generated_at: 2026-12-14T10:10:39.101666+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/tools/generate-seed-images.ts

## Purpose
A one-off CLI tool (`npm run tool -- scenario:images`) that generates the demo catalogue's images. It downloads one Lorem Picsum photo per product/user role and runs it through the same digest/thumbnail pipeline a real upload uses, then writes the results to `public/images/seed/` and two generated JSON manifests. The result is that the seed images are processed like production output rather than hand-placed or hot-linked.

## Key elements
- `PRODUCT_ROLES`: five named product roles (`dogFoodStandard`, `heaterSoftDeleted`, `scratchPostOutOfStock`, `dogBedPremium`, `bundleInactive`) plus `FILLER_IMAGE_ROLE_KEYS`. `barebones` is deliberately excluded because it has no image.
- `USER_ROLES`: `root` and `customer`, the two accounts that carry an avatar.
- `fetchSourcePhoto(picsumSeed)`: fetches an 800×600 photo from `picsum.photos/seed/<seed>/800/600`. The seed pins the photo, so runs are reproducible. Throws on a non-OK response.
- `randomName(extension)`: 16 random bytes as hex plus the extension, matching the upload middleware's naming.
- `generateOne(manifestKey, picsumSeed)`: fetches the photo, calls `digestImage(source, 'image/jpeg')` and `thumbnailImage(source)`, writes a `.jpg` original and a `.webp` thumbnail, and returns an `ImageEntry` (`imageUrl`, `thumbnailUrl`).
- `removeStale(directory, extension, keep)`: deletes files in one directory (not recursive) with the given extension whose names this run did not write.
- `writeManifest(relativePath, manifest)`: writes a JSON manifest with 4-space indent and a trailing newline.
- `main()`: creates the directories, generates all product and user images sequentially, sweeps stale originals and thumbnails, then writes both manifests. Failures print the stack and set `process.exitCode = 1`.

## Relationships
- `scenarios/products-filler.ts`: supplies `FILLER_IMAGE_ROLE_KEYS`, the fixed pool of filler roles appended to `PRODUCT_ROLES`. The pool is independent of the generated grid size, so growing the grid needs no new downloads. The file header also names this module as one of the readers of the generated manifests.
- `src/infrastructure/adapters/image.ts`: supplies `digestImage` and `thumbnailImage`, the production image pipeline reused here.
- `src/infrastructure/config/dotenv.ts`: imported for its side effect, which loads environment config. The header notes that `digestImage` downscales to `NODE_IMAGE_MAX_DIMENSION`.

## Notes
- It is not part of `regenerate`. It needs the network, and its binary output should be reviewed before commit.
- It overwrites both generated manifests (`scenarios/products-images.generated.json` and `scenarios/users-images.generated.json`). It also deletes any `*.jpg` in `public/images/seed/` and any `*.webp` in `thumbs/v1/` that the current role list no longer names. Other files, such as `README.md`, and nested directories are untouched.
- Thumbnails go to `public/images/seed/thumbs/v1/`, not the runtime `images/thumbs/v1/`, so both files stay inside the directory `.gitignore` already commits. The `v1` path is versioned so a changed pipeline would write `v2`.
- Picsum seeds are namespaced (`product-<role>`, `user-<role>`) so a product and a user role with the same name never fetch the same photo.
- Filenames are random on every run, so re-running changes the committed filenames even though the photos are the same.
- Downloads run sequentially.
