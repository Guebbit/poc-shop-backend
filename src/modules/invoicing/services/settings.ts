/**
 * @module
 * The shop's invoicing settings: dated, add-only entries, the newest in force. What checkout reads
 * (the consumer policy and the IDs to ask), what issuing reads (the policy, the PDF title and
 * notice), and the stop mark the cross-border digital rule pauses sales at. Never edited: a change
 * is a new entry, and who added it and when is the log.
 *
 * @see docs/modules/invoicing.md#settings
 */

import type { AuthContext, CallerContext, CurrentInvoicingSetting, InvoicingSetting } from '@types';
import { padDecimal } from '@domain-primitives/money';
import {
    generateReject,
    generateSuccess,
    type ResponseReject,
    type ResponseSuccess
} from '@infrastructure/http/response';
import { t } from '@infrastructure/i18n';
import { recordAudit } from '@infrastructure/observability/audit';
import { UNSCOPED } from '@infrastructure/persistence/create-repository';
import { holds } from '@kernel/ability';
import { anonymousCaller, callerForSubject, systemCallerContext } from '@kernel/permissions';
import { shopCurrency } from '@modules/shop';
import { invoicingAuditActions } from '../audit';
import { invoicingDefaultsFor } from '../defaults';
import type { InvoicingSettingRow } from '../model';
import { invoicingSettingRepository } from '../repository';

/** What an issue reads when the shop has no entry: every sale is kept as a sale record. */
export const NO_SETTING = {
    consumerInvoicePolicy: 'never',
    askedIds: []
} as const satisfies CurrentInvoicingSetting;

/** The newest entry, or none when the shop never started one. */
export const currentSetting = (): Promise<InvoicingSettingRow | undefined> =>
    invoicingSettingRepository.newest();

/**
 * A stored entry as the contract's `InvoicingSetting`.
 * @param row - the stored row
 */
const presentSetting = (row: InvoicingSettingRow): InvoicingSetting => ({
    ...row,
    stopMark: padDecimal(row.stopMark, shopCurrency()),
    createdAt: row.createdAt.toISOString()
});

/**
 * Who an entry is credited to: the caller's id, `system` for the starting values.
 * @param context - who acted
 */
const creatorOf = (context: CallerContext): string => context.caller.id ?? 'unknown';

/**
 * Write one entry, with its audit row.
 * @param values - the entry's fields
 * @param context - who acted
 * @returns the stored entry
 */
export const addSetting = (
    values: Omit<InvoicingSettingRow, 'id' | 'createdAt' | 'createdBy'>,
    context: CallerContext
): Promise<InvoicingSetting> => {
    const stamp = { createdAt: new Date(), createdBy: creatorOf(context) };
    return invoicingSettingRepository.create({ ...values, ...stamp }).then((created) => {
        recordAudit(context, {
            action: invoicingAuditActions.ADMIN_INVOICING_SETTING_CREATED,
            outcome: 'success',
            targetType: 'invoicing_setting',
            targetId: String(created._id)
        });
        return presentSetting({ id: String(created._id), ...values, ...stamp });
    });
};

/**
 * Every entry, newest first.
 * @param context - who asked
 */
export const listSettings = (context: CallerContext): Promise<InvoicingSetting[]> =>
    invoicingSettingRepository
        .search({ page: 1, pageSize: 100 }, UNSCOPED, { createdAt: -1, _id: -1 })
        .then(({ items }) => {
            recordAudit(context, {
                action: invoicingAuditActions.ADMIN_INVOICING_SETTING_VIEWED,
                outcome: 'success'
            });
            return items.map((row) => presentSetting(row));
        });

/**
 * What checkout needs of the newest entry, for a caller who holds `read:InvoicingSetting` (guests
 * included). Never the stop mark.
 * @param authContext - the caller, or `undefined` for a guest
 */
export const readCurrent = (
    authContext: AuthContext | undefined
): Promise<ResponseSuccess<CurrentInvoicingSetting> | ResponseReject> => {
    const caller = authContext
        ? callerForSubject(authContext, 'InvoicingSetting')
        : anonymousCaller();
    if (!holds(caller, 'read', 'InvoicingSetting'))
        return Promise.resolve(generateReject(403, [t('generic.error-forbidden')]));
    return currentSetting().then((row) =>
        generateSuccess(
            row
                ? { consumerInvoicePolicy: row.consumerInvoicePolicy, askedIds: row.askedIds }
                : NO_SETTING
        )
    );
};

/**
 * Write the starting entry of the shop's country, only while the store holds no entry at all, as
 * the system actor. Run again, it adds nothing.
 *
 * @param country - the shop's country, ISO 3166 alpha-2
 * @returns whether the file starts the country, and how many entries were written
 */
export const bootstrapSettings = (
    country: string
): Promise<{ known: boolean; written: number }> => {
    const defaults = invoicingDefaultsFor(country);
    if (!defaults) return Promise.resolve({ known: false, written: 0 });
    return invoicingSettingRepository.isEmpty().then((empty) =>
        empty
            ? addSetting(defaults, systemCallerContext('InvoicingSetting')).then(() => ({
                  known: true,
                  written: 1
              }))
            : { known: true, written: 0 }
    );
};
