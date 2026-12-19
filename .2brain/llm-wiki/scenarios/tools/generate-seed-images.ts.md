---
source: scenarios/tools/generate-seed-images.ts
source_sha256: 609961846962966b2b735a304acb375541d42cf8fbb29b1bafa2a6621e71de75
context_sha256: 9aa3c929ecb4352170f2779725379972bef1ea7a4da6e1e4d0b2ff02d491daef
generated_at: 2026-12-19T10:36:09.447592+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/tools/generate-seed-images.ts

## Purpose
A one-off CLI tool (`npm run tool -- scenario:images`) that generates the demo catalogue's seed images. It downloads one seeded photo per product/user role from Lorem Picsum. It then runs each photo through the same digest/thumbnail pipeline a real upload uses, and writes the results into `public/images/seed/`. It also writes two generated JSON manifests that the scenario files read.

## Key elements
- `SEED_ROOT` / `THUMBS_ROOT`: output directories, `public/images/seed` and `public/images/seed/thumbs/v1`.
- `ImageEntry`: `{ imageUrl, thumbnailUrl }` public paths for one role.
- `PRODUCT_ROLES`: five named product roles (`dogFoodStandard`, `heaterSoftDeleted`, `scratchPostOutOfStock`, `dogBedPremium`, `bundleInactive`) plus `FILLER_IMAGE_ROLE_KEYS`. `barebones` is deliberately excluded because it has no image.
- `USER_ROLES`: `root` and `customer`.
- `fetchSourcePhoto(picsumSeed)`: fetches an 800×600 photo from `picsum.photos/seed/<seed>/800/600` with global `fetch`. It throws on a non-OK response.
- `randomName(extension)`: a 16-random-byte hex filename, matching the real upload naming convention.
- `generateOne(manifestKey, picsumSeed)`: downloads the photo, runs `digestImage` (as `image/jpeg`) and `thumbnailImage`, and writes a `.jpg` original and a `.webp` thumbnail. It returns the `ImageEntry`.
- `removeStale(directory, extension, keep)`: deletes files in one directory (not recursive) that have the given extension and are not in the keep set.
- `writeManifest(relativePath, manifest)`: writes JSON with 4-space indent and a trailing newline.
- `main()`: creates the directories, generates all product and user images, sweeps stale `.jpg` and `.webp` files, and writes both manifests. Failures print the stack and set `process.exitCode = 1`.

## Relationships
- `src/infrastructure/adapters/image.ts` (`@infrastructure/adapters/image`): supplies `digestImage` and `thumbnailImage`, so seed bytes are processed like production output.
- `scenarios/products-filler.ts` (`@scenarios/products-filler`): supplies `FILLER_IMAGE_ROLE_KEYS`, the fixed pool of filler roles. Per the file's header comment, it is also one of the readers of the generated manifests.
- `src/infrastructure/config/dotenv.ts` (`@infrastructure/config/dotenv`): imported for its side effect of loading env config. The image pipeline reads settings such as `NODE_IMAGE_MAX_DIMENSION` (per the file's comments).
- `public/images/seed/` (including `0abc23b39789466a46b30b3d566216b3.jpg` and `README.md`): the output directory. The `.jpg` is an example generated original. `README.md` sits in this directory and is not touched, because the sweep only deletes files with the given extension.

## Notes
- It is not part of `regenerate`. It uses the network, and its binary output should be reviewed before commit.
- Each role's Picsum seed (`product-<role>` or `user-<role>`) pins its photo. Filenames are random on every run, though, so each run overwrites both manifests and replaces the files.
- The stale sweep deletes any `.jpg` directly in `seed/` and any `.webp` directly in `seed/thumbs/v1/` that this run did not write.
- Thumbnails go under `seed/thumbs/v1/`, not the runtime `images/thumbs/v1/`. This keeps everything inside the directory `.gitignore` already commits.
- The 800×600 fetch size is deliberate: `digestImage` never upscales, so a larger download would be wasted.
