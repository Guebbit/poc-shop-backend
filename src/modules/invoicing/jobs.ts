/**
 * @module
 * The scheduled jobs `invoicing` owns: the stored-PDF reaper, the buyer-block reaper and the
 * e-invoice sweep.
 *
 * @see docs/reference/ops.md#scheduled-jobs
 */

import type { JobDeclaration } from '@kernel/registry';
import { invoicingJobData } from './jobs.generated';
import { logger } from '@infrastructure/adapters/logger';
import { reapDocuments } from './providers/document-store';
import { invoicingConfig } from './config';
import { eraseDueBuyers } from './services/retention';
import { sweepTransmissions } from './services/transmission';
import { DAY_MS } from '@domain-primitives/time';

/** The jobs `invoicing` owns. */
export const invoicingJobs: readonly JobDeclaration[] = [
    {
        ...invoicingJobData.reapInvoicePdfs,
        // Zero days is a retention window of nothing: everything stored is reaped.
        run: () =>
            reapDocuments(invoicingConfig().NODE_INVOICE_PDF_RETENTION_DAYS * DAY_MS).then(
                ({ checked, reaped }) => {
                    logger.info({ message: 'Stored documents reaped.', checked, reaped });
                }
            ),
        // The sweep never touches Mongo; only the outcome record does.
        connectFirst: false
    },
    {
        ...invoicingJobData.reapInvoices,
        run: () =>
            eraseDueBuyers().then((erased) => {
                logger.info({ message: 'Invoice buyer blocks erased.', ...erased });
            })
    },
    {
        ...invoicingJobData.sweepEinvoices,
        run: () =>
            sweepTransmissions().then(({ checked, failed }) => {
                logger.info({ message: 'Pending e-invoices swept.', checked, failed });
                // A sweep that sent nothing must not end as a success: the red streak is the alert.
                if (failed > 0)
                    throw new Error(
                        `${String(failed)} of ${String(checked)} e-invoices could not be sent or checked.`
                    );
            })
    }
];
