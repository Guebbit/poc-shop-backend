/**
 * @module
 * In any module: the service is the one door. Here: adding and listing the three kinds of entry.
 * An add is checked (its start day is today or later), written, audited and answered; the
 * `insert*` steps write without the date check, for the starting values only, and stay behind
 * `bootstrap`.
 *
 * @see docs/modules/tax-rules.md#the-pipeline
 */

import type {
    CallerContext,
    CountrySetting,
    CreateCountrySettingRequest,
    CreateExemptionReasonRequest,
    CreateTaxRateRequest,
    ExemptionReason,
    TaxRate
} from '@types';
import {
    fieldError,
    generateReject,
    generateSuccess,
    type ResponseReject,
    type ResponseSuccess
} from '@infrastructure/http/response';
import { t } from '@infrastructure/i18n';
import { announceInTransaction } from '@kernel/outbox';
import { recordAudit } from '@infrastructure/observability/audit';
import { UNSCOPED } from '@infrastructure/persistence/create-repository';
import type { PaginatedMeta } from '@infrastructure/persistence/search';
import { shopDayOf, startOfShopDay } from '@modules/shop';
import { taxRulesAuditActions } from '../audit';
import { TAX_RATE_ADDED } from '../events';
import { NEWEST_FIRST } from '../model';
import type { CountrySettingRow, ExemptionReasonRow, TaxRateRow } from '../model';
import { presentCountrySetting, presentExemptionReason, presentTaxRate } from '../presenter';
import {
    countrySettingRepository,
    exemptionReasonRepository,
    taxRateRepository
} from '../repository';

/** A page of rows, as the list endpoints answer it. */
export interface Page<TWire> {
    items: TWire[];
    meta: PaginatedMeta;
}

/** What a list is asked: the page, as it arrives from a query string. */
export interface PageFilters {
    page?: string | number;
    pageSize?: string | number;
}

/**
 * Who an entry is credited to: the caller's id, `system` for a job.
 * @param context - who acted
 */
const creatorOf = (context: CallerContext): string => context.caller.id ?? 'unknown';

/**
 * The refusal of a start day before today on the shop's calendar, or nothing when it is allowed.
 * `YYYY-MM-DD` text orders like the days it names.
 * @param validFrom - the start day asked for
 */
const refusePast = (validFrom: string): ResponseReject | undefined =>
    validFrom < shopDayOf(new Date())
        ? generateReject(422, [fieldError('validFrom', t('tax-rules.valid-from-past'))])
        : undefined;

/**
 * As {@link refusePast}, except that a day before today is allowed while it is before the first
 * entry of its class or key: that stretch of the calendar has no entry yet, so nothing issued
 * can change. Every period that had an entry stays closed.
 * @param validFrom - the start day asked for
 * @param firstStart - the start day of the class's or key's first entry; none when it has none
 */
const refusePastAfterFirst = (
    validFrom: string,
    firstStart: Promise<Date | undefined>
): Promise<ResponseReject | undefined> =>
    firstStart.then((first) =>
        first === undefined || validFrom < shopDayOf(first) ? undefined : refusePast(validFrom)
    );

/**
 * Write one VAT rate, with its audit row. No date check: see the module header. Every entry
 * announces `tax_rate.added` in the same transaction, so a missing-rate to-do for the class closes,
 * a future start included; if the class still has no rate in force, the next refusal opens it again.
 * @param values - the rate and the day it starts
 * @param context - who acted
 * @returns the stored row
 */
export const insertTaxRate = (
    values: CreateTaxRateRequest,
    context: CallerContext
): Promise<TaxRateRow> => {
    const stamp = {
        validFrom: startOfShopDay(values.validFrom),
        createdAt: new Date(),
        createdBy: creatorOf(context)
    };
    return announceInTransaction(
        (session) =>
            taxRateRepository.create(
                { taxClass: values.taxClass, rate: values.rate, ...stamp },
                session
            ),
        (created) => [
            {
                name: TAX_RATE_ADDED,
                payload: { taxClass: values.taxClass },
                aggregateId: String(created._id)
            }
        ]
    ).then((created) => {
        recordAudit(context, {
            action: taxRulesAuditActions.ADMIN_TAX_RATE_CREATED,
            outcome: 'success',
            targetType: 'tax_rate',
            targetId: String(created._id)
        });
        return { id: String(created._id), taxClass: values.taxClass, rate: values.rate, ...stamp };
    });
};

/**
 * Write one exemption reason, with its audit row. No date check: see the module header.
 * @param values - the reason and the day it starts
 * @param context - who acted
 * @returns the stored row
 */
export const insertExemptionReason = (
    values: CreateExemptionReasonRequest,
    context: CallerContext
): Promise<ExemptionReasonRow> => {
    const { validFrom, ...fields } = values;
    const stamp = {
        validFrom: startOfShopDay(validFrom),
        createdAt: new Date(),
        createdBy: creatorOf(context)
    };
    return exemptionReasonRepository.create({ ...fields, ...stamp }).then((created) => {
        recordAudit(context, {
            action: taxRulesAuditActions.ADMIN_EXEMPTION_REASON_CREATED,
            outcome: 'success',
            targetType: 'exemption_reason',
            targetId: String(created._id)
        });
        return { id: String(created._id), ...fields, ...stamp };
    });
};

/**
 * Write one country setting, with its audit row. No date check: see the module header.
 * @param values - the setting and the day it starts
 * @param context - who acted
 * @returns the stored row
 */
export const insertCountrySetting = (
    values: CreateCountrySettingRequest,
    context: CallerContext
): Promise<CountrySettingRow> => {
    const { validFrom, ...fields } = values;
    const stamp = {
        validFrom: startOfShopDay(validFrom),
        createdAt: new Date(),
        createdBy: creatorOf(context)
    };
    return countrySettingRepository.create({ ...fields, ...stamp }).then((created) => {
        recordAudit(context, {
            action: taxRulesAuditActions.ADMIN_COUNTRY_SETTING_CREATED,
            outcome: 'success',
            targetType: 'country_setting',
            targetId: String(created._id)
        });
        return { id: String(created._id), ...fields, ...stamp };
    });
};

/**
 * The shared shape of an add: refuse a start day that is not allowed, else write and answer 201.
 * @param refusal - the refusal of the start day asked for, if any
 * @param insert - writes the entry
 * @param present - the stored row as the contract's shape
 */
const addChecked = <TRow, TWire>(
    refusal: ResponseReject | undefined | Promise<ResponseReject | undefined>,
    insert: () => Promise<TRow>,
    present: (row: TRow) => TWire
): Promise<ResponseSuccess<TWire> | ResponseReject> =>
    Promise.resolve(refusal).then(
        (refused) => refused ?? insert().then((row) => generateSuccess(present(row), 201))
    );

/**
 * Add a VAT rate.
 * @param payload - the validated body
 * @param context - who acted
 * @returns the added entry, or a 422 for a start day before today that follows an entry of the class
 */
export const addTaxRate = (
    payload: CreateTaxRateRequest,
    context: CallerContext
): Promise<ResponseSuccess<TaxRate> | ResponseReject> =>
    addChecked(
        refusePastAfterFirst(payload.validFrom, taxRateRepository.firstStartOf(payload.taxClass)),
        () => insertTaxRate(payload, context),
        presentTaxRate
    );

/**
 * Add an exemption reason, the wording a VAT-free line carries from its first day.
 * @param payload - the validated body
 * @param context - who acted
 * @returns the added entry, or a 422 for a start day before today that follows an entry of the key
 */
export const addExemptionReason = (
    payload: CreateExemptionReasonRequest,
    context: CallerContext
): Promise<ResponseSuccess<ExemptionReason> | ResponseReject> =>
    addChecked(
        refusePastAfterFirst(
            payload.validFrom,
            exemptionReasonRepository.firstStartOf(payload.key)
        ),
        () => insertExemptionReason(payload, context),
        presentExemptionReason
    );

/**
 * Add a country setting.
 * @param payload - the validated body
 * @param context - who acted
 * @returns the added entry, or a 422 for a start day before today
 */
export const addCountrySetting = (
    payload: CreateCountrySettingRequest,
    context: CallerContext
): Promise<ResponseSuccess<CountrySetting> | ResponseReject> =>
    addChecked(
        refusePast(payload.validFrom),
        () => insertCountrySetting(payload, context),
        presentCountrySetting
    );

/**
 * A page of VAT rates, newest first.
 * @param filters - page and pageSize as they arrive from a query string
 * @param context - who asked
 */
export const listTaxRates = (
    filters: PageFilters,
    context: CallerContext
): Promise<Page<TaxRate>> =>
    taxRateRepository.search(filters, UNSCOPED, NEWEST_FIRST).then(({ items, meta }) => {
        recordAudit(context, {
            action: taxRulesAuditActions.ADMIN_TAX_RATE_VIEWED,
            outcome: 'success'
        });
        return { items: items.map((row) => presentTaxRate(row)), meta };
    });

/**
 * A page of exemption reasons, newest first.
 * @param filters - page and pageSize as they arrive from a query string
 * @param context - who asked
 */
export const listExemptionReasons = (
    filters: PageFilters,
    context: CallerContext
): Promise<Page<ExemptionReason>> =>
    exemptionReasonRepository.search(filters, UNSCOPED, NEWEST_FIRST).then(({ items, meta }) => {
        recordAudit(context, {
            action: taxRulesAuditActions.ADMIN_EXEMPTION_REASON_VIEWED,
            outcome: 'success'
        });
        return { items: items.map((row) => presentExemptionReason(row)), meta };
    });

/**
 * A page of country settings, newest first.
 * @param filters - page and pageSize as they arrive from a query string
 * @param context - who asked
 */
export const listCountrySettings = (
    filters: PageFilters,
    context: CallerContext
): Promise<Page<CountrySetting>> =>
    countrySettingRepository.search(filters, UNSCOPED, NEWEST_FIRST).then(({ items, meta }) => {
        recordAudit(context, {
            action: taxRulesAuditActions.ADMIN_COUNTRY_SETTING_VIEWED,
            outcome: 'success'
        });
        return { items: items.map((row) => presentCountrySetting(row)), meta };
    });
