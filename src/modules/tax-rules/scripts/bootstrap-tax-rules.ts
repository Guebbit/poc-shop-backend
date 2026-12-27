#!/usr/bin/env tsx
/**
 * @module
 * Give a fresh database its starting VAT rates and country rules — `npm run tool -- tax-rules:bootstrap`.
 *
 * Each kind is written from the shop country's defaults (`defaults.countries.yaml`) only while it
 * holds no entry at all, as the system actor; run again, it adds nothing. Once any entry exists the
 * staff's screen owns the kind, and editing the file changes nothing here.
 *
 * Run before `app`, `worker`, `worker-heavy` and `cron` start, after `access:bootstrap` — see
 * `deploy:setup` in `package.json`.
 *
 * @see docs/modules/tax-rules.md#starting-values
 */
import '@infrastructure/config/dotenv';
// Before any model loads: Mongoose defaults are read at schema build.
import '@infrastructure/runtime/mongoose-boot';
import { startJob, stopDatabase } from '@infrastructure/runtime/database';
import { logger } from '@infrastructure/adapters/logger';
import { shopCountry } from '@modules/shop';
import { taxRulesService } from '../services';
import { runScript } from '../../../../scripts/run-script';

/** Connect, seed every empty kind, and log what was written. */
const main = (): Promise<void> =>
    startJob()
        .then(() => taxRulesService.bootstrap(shopCountry()))
        .then(({ known, written }) => {
            if (!known) {
                logger.warn(
                    `No starting VAT values for country ${shopCountry()}: add the rates and rules on the VAT screen before the first sale.`
                );
                return;
            }
            logger.info(
                `VAT starting values written: ${written.rates} rates, ${written.exemptionReasons} exemption reasons, ${written.countrySettings} country settings (a kind that already had entries was left alone).`
            );
        });

// `undefined`: a deploy-time setup script, not a `docker/crontab` job — see `run-script.ts`.
// eslint-disable-next-line @typescript-eslint/no-floating-promises -- runScript never rejects (failure is reported via process.exitCode)
void runScript(undefined, main, stopDatabase);
