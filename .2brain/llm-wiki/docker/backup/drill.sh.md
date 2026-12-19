---
source: docker/backup/drill.sh
<<<<<<< HEAD
source_sha256: 33225c43d6f78bfc975c04c88daa6ebf967be39deeb20d966b60d7cbff7bea81
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T09:48:01.611121+00:00
=======
source_sha256: c85d531cdd668596491bb90144defb7afb465a02a1de28e0b4daade7265a1305
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T05:56:22.516828+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# docker/backup/drill.sh

## Purpose
<<<<<<< HEAD
An end-to-end proof of the backup system, driven entirely by plain `docker run` (no compose, no published host ports). It starts a real replica-set Mongo, a real Garage media bucket and, when relevant, Postgres and an rclone append-only server. It runs the backup image against them and verifies backup, deduplication, restore and failure behavior. It leaves nothing behind. It is run with `npm run backup:drill` and in CI as the `backup-drill` job (docs: `docs/operate/backups.md#the-restore-drill`).

## Key elements
- **Setup variables**: `ID` (`boilerplate-bdrill<pid>`) names the containers and the network. `TMP` is a temp dir holding generated secrets. `IMAGE` defaults to `boilerplate-backup:drill` and can be overridden with `BACKUP_DRILL_IMAGE`. The Mongo, Garage, Postgres and rclone images are parsed with `sed` from the compose files, so the drill uses the same pins as production. The Gatus image is `BACKUP_DRILL_GATUS_IMAGE`, defaulting to a pinned tag.
- **`step` / `die`**: print a heading, or fail with `BACKUP DRILL FAILED: …`.
- **`cleanup` (EXIT trap)**: removes containers and volumes labelled `$ID`, the network, the built image and `$TMP`. It prints `BACKUP DRILL PASSED` only if the exit code is 0 and `PASS=1`. `BACKUP_DRILL_KEEP` skips removal.
- **`run`** and **`volume`**: wrap `docker run` and `docker volume create`, adding the labels `$ID` and `crew=boilerplate`.
- **`backup_image <script> [args]`**: runs one script from the backup image once, mirroring the `backup` service. It runs as user 1000:1000, read-only, with all capabilities dropped, with secrets mounted, the CA, cache, repo and media-mirror volumes attached, and `BACKUP_*` env vars set. `EXTRA` adds more `docker run` flags.
- **`raw_size`**: restic's raw-data size, from `restic stats --mode raw-data --json`.
- **`data_blobs`**: the number of data blobs in the repository, from `restic list blobs`.
- **`snapshots_tagged <tag>`**: the number of restic snapshots with a tag.
- **`mongosh_root`**: runs `mongosh` as root over TLS inside the database container.
- **`wait_for_garage`**: polls `/garage status` for up to 60 seconds.

Visible steps in the script:
1. Build the backup image.
2. Generate random secrets, including the heartbeat token `drill-token`, and create an `--internal` network and labelled volumes.
3. Start Mongo the way production does: `--replSet rs0`, keyFile, `requireTLS`, with the `backup` role created by an init script, then run a replica-set init script.
4. Start a single-node Garage.
5. Seed three collections (4000 documents each), and upload a 2 MB random image file to `media/images/` over S3 with rclone.
6. Run `backup-job`. Record the raw size and blob count. Assert that no `helpdesk-db` snapshot exists while Zammad's Postgres is absent.
7. Insert 100 documents and run `backup-job` twice more, comparing raw size and blob counts to check deduplication.

The later steps listed in the header comment (restore drill, damaged repository, Zammad with Postgres, append-only second-machine kit) are not visible in the excerpt.

## Relationships
No graph neighbors; this script is a standalone entry point with no dependency-graph connections.

## Notes
- Everything uses a private `--internal` Docker network. The drill uses its own Garage bucket and key and never reads live ones.
- Secret files are made `0644` and the temp dirs `0755` so the unprivileged container users can read them.
- Containers are named `boilerplate-bdrill<pid>-*` and labelled `crew=boilerplate`, so a leftover can be traced to its owner.
- The built image is removed at the end, but only if the drill built it.
- The dedup check allows for the dump's last chunk being rewritten each run. The header comment says uncompressed archives are what let restic deduplicate.
- `BACKUP_HEARTBEAT_URL` and `BACKUP_REPOSITORY` are taken from the caller's environment, if set. The repository defaults to `/repo`.
=======
An end-to-end proof that the backup system works, using plain `docker run` (no compose, no host ports). It starts a real replica-set Mongo and a real Garage media bucket, backs them up with the backup image into a local restic repository, and checks deduplication. It then runs the restore drill into throwaway instances and checks that a damaged repository and the second-machine kit (an rclone append-only server) behave as intended. Run it with `npm run backup:drill`, or in CI as the `backup-drill` job. It cleans up after itself.

## Key elements
- **Setup variables**: `ID` is `boilerplate-bdrill<pid>`. It names the containers and the private `--internal` network, and labels everything. `IMAGE` comes from `BACKUP_DRILL_IMAGE` and defaults to `boilerplate-backup:drill`. The Mongo, Garage and rclone images are read with `sed` from `compose.yaml` and `compose.backup-server.yaml` so they match the pinned versions. The Gatus image comes from `BACKUP_DRILL_GATUS_IMAGE`.
- **`step` / `die`**: print a step heading, and fail the drill with a message.
- **`cleanup`** (EXIT trap): removes labelled containers, volumes, the network, the built image and the temp dir. It prints `BACKUP DRILL PASSED` only if the exit code is 0 and `PASS=1`. Setting `BACKUP_DRILL_KEEP` skips the removal.
- **`run` / `volume`**: `docker run` and `docker volume create` with the drill label (`$ID`) and `crew=boilerplate`.
- **`backup_image <script> [args]`**: runs one script from the backup image once, as the `backup` service would. It runs as user 1000:1000, read-only, with all capabilities dropped and a tmpfs `/tmp`. It mounts the secrets, the CA, and the cache, repo and media-mirror volumes. It passes the media endpoint, host, repository and heartbeat URL as env vars. `EXTRA` holds additional `docker run` flags.
- **`raw_size` / `data_blobs`**: use restic inside the image to report the repository's stored bytes (`stats --mode raw-data`) and its count of data blobs (`list blobs`).
- **`mongosh_root`**: runs a root-credentialed `mongosh` over TLS inside the database container.
- **`wait_for_garage`**: polls `/garage status` for up to 60 seconds.
- **`throwaway`**: starts a fresh no-auth Mongo (`restore-drill-db`) and a fresh Garage (`restore-drill-media`) to restore into. Its definition is cut off in the visible source.
- **Steps visible**:
  - Build the backup image from `docker/Dockerfile.backup`.
  - Generate random secrets and create the network and volumes.
  - Start Mongo with a keyFile, TLS and `--replSet rs0`, using `docker/mongo-entrypoint.sh` and `docker/mongo-init.js`. `docker/mongo-rs-init.sh` initialises the replica set.
  - Start Garage with `docker/garage.toml`.
  - Seed three collections of 4000 docs each, and upload a 2 MB random `images/photo.jpg` over S3 with rclone.
  - Run `backup-job` three times: first, after a small change, and with nothing changed.
  - Fail unless the unchanged run adds at most 2 data blobs.

## Relationships
This file has no dependency-graph neighbors and is a standalone entry point.

## Notes
- The script `cd`s to the repo root, so it can be launched from anywhere.
- It uses `set -euo pipefail`, and the drill's own bucket, key and secrets are random or fixed throwaways. Live ones are never read.
- Deduplication is checked by counting blobs, not bytes. A byte threshold near restic's chunk size (up to 8 MiB) would flap with the dump's size.
- The secret files are `chmod 0644` and the temp dirs `0755` so the container's uid 1000 can read them.
- Leftover containers are traceable by the `boilerplate-bdrill<pid>-*` names and the labels.
>>>>>>> core
