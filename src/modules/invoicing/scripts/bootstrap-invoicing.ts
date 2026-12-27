#!/usr/bin/env tsx
/**
 * @module
 * Give a fresh database its starting invoicing settings — `npm run tool -- invoicing:bootstrap`.
 *
 * The entry comes from the shop country's defaults (`defaults.countries.yaml`) only while the store
 * holds no entry at all, as the system actor; run again, it adds nothing. Once any entry exists the
 * staff's screen owns it, and editing the file changes nothing here. Without an entry every sale is
 * kept as a sale record.
 *
 * Run before `app`, `worker`, `worker-heavy` and `cron` start, after `tax-rules:bootstrap` — see
 * `deploy:setup` in `package.json`.
 *
 * @see docs/modules/invoicing.md#settings
 */
import '@infrastructure/config/dotenv';
// Before any model loads: Mongoose defaults are read at schema build.
import '@infrastructure/runtime/mongoose-boot';
import { startJob, stopDatabase } from '@infrastructure/runtime/database';
import { logger } from '@infrastructure/adapters/logger';
import { shopCountry } from '@modules/shop';
import { bootstrapSettings } from '../services/settings';
import { runScript } from '../../../../scripts/run-script';

/** Connect, seed the empty store, and log what was written. */
const main = (): Promise<void> =>
    startJob()
        .then(() => bootstrapSettings(shopCountry()))
        .then(({ known, written }) => {
            if (!known) {
                logger.warn(
                    `No starting invoicing settings for country ${shopCountry()}: add them on the invoicing settings screen before the first sale.`
                );
                return;
            }
            logger.info(
                `Invoicing starting settings written: ${String(written)} entry (a store that already had one was left alone).`
            );
        });

// `undefined`: a deploy-time setup script, not a `docker/crontab` job — see `run-script.ts`.
// eslint-disable-next-line @typescript-eslint/no-floating-promises -- runScript never rejects (failure is reported via process.exitCode)
void runScript(undefined, main, stopDatabase);
