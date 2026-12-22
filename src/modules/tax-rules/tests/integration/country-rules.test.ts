/**
 * @module
 * The country rules: the allowed VAT categories with the stamp-duty rule (one dated entry), and the
 * exemption reasons (dated entries per key). Same discipline as the rates: add-only, never before
 * today, the newest entry for a key and day wins; `countryRulesAt` answers what is in force on a day.
 */

import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs } from '@tests/http';
import { observePort } from '@tests/ports';
import { testCallerContext } from '@tests/callers';
import * as auditPort from '@infrastructure/observability/audit';
import { startOfShopDay } from '@modules/shop';
import { taxRulesAuditActions } from '../../audit';
import { taxRulesService } from '../../services';
import { dayFromToday } from '../factories';

jest.mock('@infrastructure/observability/audit', () =>
    jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()
);

setupTestDb();
afterEach(() => jest.clearAllMocks());

/** The shop's noon of a day, an instant well inside it. */
const noonOf = (day: string): Date => new Date(startOfShopDay(day).getTime() + 12 * 3_600_000);

/** A stamp rule a test can recognise. */
const STAMP = { threshold: '77.47', amount: '2.00', naturaCodes: ['N4'] };

/** An exemption reason body, with whatever a case wants to vary. */
const reason = (overrides: Record<string, unknown> = {}) => ({
    key: 'art_10',
    text: 'Esente art. 10',
    naturaCode: 'N4',
    legalReference: 'art. 10 DPR 633/72',
    validFrom: dayFromToday(0),
    ...overrides
});

describe('POST /tax-rules/country-settings', () => {
    it('adds an entry with the allowed categories and the stamp rule', async () => {
        const { user, bearer } = await authenticateAs('admin');

        const response = await api()
            .post('/tax-rules/country-settings')
            .set('Authorization', bearer)
            .send({ allowedCategories: ['S', 'E'], stamp: STAMP, validFrom: dayFromToday(0) });

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({
            allowedCategories: ['S', 'E'],
            stamp: STAMP,
            validFrom: dayFromToday(0),
            createdBy: user.id
        });
    });

    it('takes a country with no stamp duty: the entry carries none', async () => {
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post('/tax-rules/country-settings')
            .set('Authorization', bearer)
            .send({ allowedCategories: ['S', 'Z'], validFrom: dayFromToday(0) });

        expect(response.status).toBe(201);
        expect(response.body).not.toHaveProperty('stamp');
        const awaited = await taxRulesService.countryRulesAt(new Date());
        expect(awaited.stamp).toBeUndefined();
    });

    it.each([
        ['a category outside S, Z and E', { allowedCategories: ['S', 'AE'] }],
        ['no category at all', { allowedCategories: [] }],
        ['a start day before today', { allowedCategories: ['S'], validFrom: dayFromToday(-1) }]
    ])('refuses %s and stores nothing', async (_name, body) => {
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post('/tax-rules/country-settings')
            .set('Authorization', bearer)
            .send({ validFrom: dayFromToday(0), ...body });

        expect(response.status).toBe(422);
        const awaited = await taxRulesService.countryRulesAt(new Date());
        expect(awaited.allowedCategories).toEqual([]);
    });

    it('stores the goodwill VAT window, and countryRulesAt returns it on its days', async () => {
        const { bearer } = await authenticateAs('admin');
        const later = dayFromToday(4);

        const response = await api()
            .post('/tax-rules/country-settings')
            .set('Authorization', bearer)
            .send({
                allowedCategories: ['S'],
                goodwillVatWindow: { months: 12 },
                validFrom: later
            });

        expect(response.status).toBe(201);
        expect(response.body.goodwillVatWindow).toEqual({ months: 12 });
        const today = await taxRulesService.countryRulesAt(new Date());
        expect(today.goodwillVatWindow).toBeUndefined();
        const afterwards = await taxRulesService.countryRulesAt(noonOf(later));
        expect(afterwards.goodwillVatWindow).toEqual({ months: 12 });
    });

    it('refuses a country setting before today, even before its first entry', async () => {
        const { bearer } = await authenticateAs('admin');
        await taxRulesService.addCountrySetting(
            { allowedCategories: ['S'], validFrom: dayFromToday(10) },
            testCallerContext
        );

        const response = await api()
            .post('/tax-rules/country-settings')
            .set('Authorization', bearer)
            .send({ allowedCategories: ['S'], validFrom: dayFromToday(-3) });

        expect(response.status).toBe(422);
    });

    it('accepts a reason starting before its key’s first entry, and refuses one after it', async () => {
        const { bearer } = await authenticateAs('admin');
        await taxRulesService.addExemptionReason(
            reason({ validFrom: dayFromToday(10) }),
            testCallerContext
        );
        const add = (validFrom: string) =>
            api()
                .post('/tax-rules/exemption-reasons')
                .set('Authorization', bearer)
                .send(reason({ validFrom }));

        const before = await add(dayFromToday(-5));
        const afterFirst = await add(dayFromToday(-1));

        expect(before.status).toBe(201);
        expect(afterFirst.status).toBe(422);
    });

    it('records one audit row per entry added', async () => {
        const { bearer } = await authenticateAs('admin');
        const auditSpy = observePort(auditPort.emitAuditEvent);

        await api()
            .post('/tax-rules/country-settings')
            .set('Authorization', bearer)
            .send({ allowedCategories: ['S'], validFrom: dayFromToday(0) });

        expect(auditSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                action: taxRulesAuditActions.ADMIN_COUNTRY_SETTING_CREATED,
                targetType: 'country_setting'
            })
        );
    });
});

describe('POST /tax-rules/exemption-reasons', () => {
    it('adds a reason with its Natura code and legal reference', async () => {
        const { user, bearer } = await authenticateAs('admin');

        const response = await api()
            .post('/tax-rules/exemption-reasons')
            .set('Authorization', bearer)
            .send(reason({ vatex: 'VATEX-EU-132' }));

        expect(response.status).toBe(201);
        expect(response.body).toMatchObject({
            key: 'art_10',
            vatex: 'VATEX-EU-132',
            naturaCode: 'N4',
            legalReference: 'art. 10 DPR 633/72',
            createdBy: user.id
        });
    });

    it.each([
        ['a key with spaces', { key: 'art 10' }],
        ['a missing legal reference', { legalReference: undefined }]
    ])('refuses %s and stores nothing', async (_name, overrides) => {
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post('/tax-rules/exemption-reasons')
            .set('Authorization', bearer)
            .send(reason(overrides));

        expect(response.status).toBe(422);
        const awaited = await taxRulesService.countryRulesAt(new Date());
        expect(awaited.exemptionReasons).toEqual([]);
    });

    it('records one audit row per entry added', async () => {
        const { bearer } = await authenticateAs('admin');
        const auditSpy = observePort(auditPort.emitAuditEvent);

        await api()
            .post('/tax-rules/exemption-reasons')
            .set('Authorization', bearer)
            .send(reason());

        expect(auditSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                action: taxRulesAuditActions.ADMIN_EXEMPTION_REASON_CREATED,
                targetType: 'exemption_reason'
            })
        );
    });
});

describe('countryRulesAt', () => {
    it('answers nothing before anything is added', async () => {
        expect(await taxRulesService.countryRulesAt(new Date())).toEqual({
            allowedCategories: [],
            exemptionReasons: []
        });
    });

    it('answers the setting in force on the day, and the later one only once it starts', async () => {
        const later = dayFromToday(4);
        await taxRulesService.addCountrySetting(
            { allowedCategories: ['S'], validFrom: dayFromToday(0) },
            testCallerContext
        );
        await taxRulesService.addCountrySetting(
            { allowedCategories: ['S', 'E'], stamp: STAMP, validFrom: later },
            testCallerContext
        );

        const awaited = await taxRulesService.countryRulesAt(new Date());

        expect(awaited.allowedCategories).toEqual(['S']);
        const after = await taxRulesService.countryRulesAt(noonOf(later));
        expect(after.allowedCategories).toEqual(['S', 'E']);
        expect(after.stamp).toEqual(STAMP);
    });

    it('lets the newest reason for a key and day win, and keeps other keys apart', async () => {
        await taxRulesService.addExemptionReason(
            reason({ text: 'First wording' }),
            testCallerContext
        );
        await taxRulesService.addExemptionReason(
            reason({ text: 'Corrected wording' }),
            testCallerContext
        );
        await taxRulesService.addExemptionReason(
            reason({ key: 'art_7', text: 'Other reason', naturaCode: 'N2.1' }),
            testCallerContext
        );

        const { exemptionReasons } = await taxRulesService.countryRulesAt(new Date());

        expect(exemptionReasons.map(({ key, text }) => [key, text]).toSorted()).toEqual([
            ['art_10', 'Corrected wording'],
            ['art_7', 'Other reason']
        ]);
    });

    it('swaps a reason for its replacement only from the replacement’s day', async () => {
        const later = dayFromToday(2);
        await taxRulesService.addExemptionReason(
            reason({ text: 'Old wording' }),
            testCallerContext
        );
        await taxRulesService.addExemptionReason(
            reason({ text: 'New wording', validFrom: later }),
            testCallerContext
        );

        const today = await taxRulesService.countryRulesAt(new Date());
        const afterwards = await taxRulesService.countryRulesAt(noonOf(later));

        expect(today.exemptionReasons.map(({ text }) => text)).toEqual(['Old wording']);
        expect(afterwards.exemptionReasons.map(({ text }) => text)).toEqual(['New wording']);
    });
});

describe('GET the country lists', () => {
    it.each(['exemption-reasons', 'country-settings'])(
        'lists /tax-rules/%s newest start day first',
        async (path) => {
            const { bearer } = await authenticateAs('admin');
            await taxRulesService.addExemptionReason(
                reason({ validFrom: dayFromToday(1) }),
                testCallerContext
            );
            await taxRulesService.addExemptionReason(
                reason({ key: 'art_7', validFrom: dayFromToday(3) }),
                testCallerContext
            );
            await taxRulesService.addCountrySetting(
                { allowedCategories: ['S'], validFrom: dayFromToday(1) },
                testCallerContext
            );
            await taxRulesService.addCountrySetting(
                { allowedCategories: ['S', 'E'], validFrom: dayFromToday(3) },
                testCallerContext
            );

            const response = await api().get(`/tax-rules/${path}`).set('Authorization', bearer);

            expect(response.status).toBe(200);
            const days = (response.body as { items: { validFrom: string }[] }).items.map(
                ({ validFrom }) => validFrom
            );
            expect(days).toEqual([dayFromToday(3), dayFromToday(1)]);
        }
    );
});
