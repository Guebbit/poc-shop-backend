/**
 * @module
 * The VAT rate entries: added one at a time, never edited or removed, and read back as "the newest
 * entry of the class that has started". An entry may start today or later, never before; a
 * correction is a new entry for the same class and day, and the newest wins.
 */

import '@tests/contract';
import { setupTestDb } from '@tests/setup-test-db';
import { api, authenticateAs, staleBearerFor } from '@tests/http';
import { testCallerContext } from '@tests/callers';
import * as auditPort from '@infrastructure/observability/audit';
import { observePort } from '@tests/ports';
import { startOfShopDay } from '@modules/shop';
import { taxRulesAuditActions } from '../../audit';
import { taxRateModel } from '../../model';
import { taxRateRepository } from '../../repository';
import { taxRulesService } from '../../services';
import { addRate, dayFromToday, seedStartingRates, startingRate } from '../factories';

jest.mock('@infrastructure/observability/audit', () =>
    jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()
);

setupTestDb();
beforeEach(seedStartingRates);
afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
});

/** The shop's noon of a day, an instant well inside it. */
const noonOf = (day: string): Date => new Date(startOfShopDay(day).getTime() + 12 * 3_600_000);

describe('POST /tax-rules/rates', () => {
    it('adds an entry starting today, credited to the admin who typed it', async () => {
        const { user, bearer } = await authenticateAs('admin');

        const response = await api()
            .post('/tax-rules/rates')
            .set('Authorization', bearer)
            .send({ taxClass: 'reduced', rate: 0.12, validFrom: dayFromToday(0) });

        expect(response.status).toBe(201);
        expect(response.headers.location).toBe('/tax-rules/rates');
        expect(response.body).toMatchObject({
            taxClass: 'reduced',
            rate: 0.12,
            validFrom: dayFromToday(0),
            createdBy: user.id
        });
        expect(await taxRulesService.rateFor('reduced', new Date())).toBe(0.12);
    });

    it('refuses a start day before today and stores nothing', async () => {
        const { bearer } = await authenticateAs('admin');
        const before = await taxRateRepository.search({}, {});

        const response = await api()
            .post('/tax-rules/rates')
            .set('Authorization', bearer)
            .send({ taxClass: 'reduced', rate: 0.12, validFrom: dayFromToday(-1) });

        expect(response.status).toBe(422);
        expect(response.body.errors[0].details.field).toBe('validFrom');
        const awaited = await taxRateRepository.search({}, {});
        expect(awaited.meta.totalItems).toBe(before.meta.totalItems);
    });

    it('accepts a start day before the class’s first entry, and refuses one after it', async () => {
        await taxRateModel.deleteMany({ taxClass: 'standard' });
        await addRate({
            taxClass: 'standard',
            rate: 0.22,
            validFrom: startOfShopDay(dayFromToday(10))
        });
        const { bearer } = await authenticateAs('admin');
        const add = (validFrom: string) =>
            api()
                .post('/tax-rules/rates')
                .set('Authorization', bearer)
                .send({ taxClass: 'standard', rate: 0.21, validFrom });

        const before = await add(dayFromToday(-5));
        const afterFirst = await add(dayFromToday(-1));

        expect(before.status).toBe(201);
        expect(afterFirst.status).toBe(422);
    });

    it('refuses the zero class, which has no rate of its own to set', async () => {
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post('/tax-rules/rates')
            .set('Authorization', bearer)
            .send({ taxClass: 'zero', rate: 0, validFrom: dayFromToday(0) });

        expect(response.status).toBe(422);
    });

    it.each([1, -0.1])('refuses a rate of %s, outside [0, 1)', async (rate) => {
        const { bearer } = await authenticateAs('admin');

        const response = await api()
            .post('/tax-rules/rates')
            .set('Authorization', bearer)
            .send({ taxClass: 'standard', rate, validFrom: dayFromToday(0) });

        expect(response.status).toBe(422);
    });

    it('leaves a customer unable to add one, and adds nothing', async () => {
        const { bearer } = await authenticateAs('user');

        const response = await api()
            .post('/tax-rules/rates')
            .set('Authorization', bearer)
            .send({ taxClass: 'standard', rate: 0.5, validFrom: dayFromToday(0) });

        expect(response.status).toBe(403);
        expect(await taxRulesService.rateFor('standard', new Date())).toBe(
            startingRate('standard')
        );
    });

    it('asks for a fresh sign-in, and adds nothing', async () => {
        const { user } = await authenticateAs('admin');
        const stale = await staleBearerFor(user, 'critical');

        const response = await api()
            .post('/tax-rules/rates')
            .set('Authorization', stale)
            .send({ taxClass: 'standard', rate: 0.5, validFrom: dayFromToday(0) });

        expect(response.status).toBe(401);
        expect(response.body.errors[0].code).toBe('REAUTH_REQUIRED');
        expect(await taxRulesService.rateFor('standard', new Date())).toBe(
            startingRate('standard')
        );
    });

    it('records one audit row per entry added', async () => {
        const { bearer } = await authenticateAs('admin');
        const auditSpy = observePort(auditPort.emitAuditEvent);

        const response = await api()
            .post('/tax-rules/rates')
            .set('Authorization', bearer)
            .send({ taxClass: 'reduced', rate: 0.12, validFrom: dayFromToday(1) });

        expect(auditSpy).toHaveBeenCalledWith(
            expect.objectContaining({
                action: taxRulesAuditActions.ADMIN_TAX_RATE_CREATED,
                targetType: 'tax_rate',
                targetId: (response.body as { id: string }).id
            })
        );
    });
});

describe('a rate entry is never edited or removed', () => {
    it('offers the repository nothing but writing a new row and reading', () => {
        expect(Object.keys(taxRateRepository).toSorted()).toEqual([
            'create',
            'firstStartOf',
            'isEmpty',
            'newestOf',
            'search'
        ]);
    });
});

describe('rateFor', () => {
    it('answers the entry in force today before a later one starts, and the later one after', async () => {
        const start = dayFromToday(3);
        await taxRulesService
            .addTaxRate({ taxClass: 'standard', rate: 0.25, validFrom: start }, testCallerContext)
            .then(() => undefined);

        expect(await taxRulesService.rateFor('standard', new Date())).toBe(
            startingRate('standard')
        );
        expect(await taxRulesService.rateFor('standard', noonOf(start))).toBe(0.25);
    });

    it('lets the newest entry for the same class and day win, so a typo is corrected by adding', async () => {
        await addRate({
            taxClass: 'reduced',
            rate: 0.12,
            validFrom: startOfShopDay(dayFromToday(0)),
            createdAt: new Date(Date.now() - 60_000)
        });
        await addRate({
            taxClass: 'reduced',
            rate: 0.11,
            validFrom: startOfShopDay(dayFromToday(0))
        });

        expect(await taxRulesService.rateFor('reduced', new Date())).toBe(0.11);
    });

    it('lets a later start day win over an earlier one added afterwards', async () => {
        await addRate({
            taxClass: 'reduced',
            rate: 0.12,
            validFrom: startOfShopDay(dayFromToday(-2))
        });
        await addRate({
            taxClass: 'reduced',
            rate: 0.09,
            validFrom: startOfShopDay(dayFromToday(-5))
        });

        expect(await taxRulesService.rateFor('reduced', new Date())).toBe(0.12);
    });

    it('keeps one class apart from another', async () => {
        await addRate({ taxClass: 'reduced', rate: 0.12 });

        expect(await taxRulesService.rateFor('standard', new Date())).toBe(
            startingRate('standard')
        );
    });

    it('answers 0 for the zero class and nothing for a class never set up', async () => {
        expect(await taxRulesService.rateFor('zero', new Date())).toBe(0);
        expect(
            await taxRulesService.rateFor('reduced', new Date(Date.parse('2000-01-01')))
        ).toBeUndefined();
    });
});

describe('GET /tax-rules/rates', () => {
    it('lists every entry, past and future, newest start day first', async () => {
        const { bearer } = await authenticateAs('admin');
        await addRate({
            taxClass: 'standard',
            rate: 0.3,
            validFrom: startOfShopDay(dayFromToday(5))
        });

        const response = await api().get('/tax-rules/rates').set('Authorization', bearer);

        expect(response.status).toBe(200);
        const { items } = response.body as { items: { validFrom: string }[] };
        expect(items[0].validFrom).toBe(dayFromToday(5));
        expect(items).toHaveLength(5);
        expect(items.map(({ validFrom }) => validFrom)).toEqual(
            items
                .map(({ validFrom }) => validFrom)
                .toSorted()
                .toReversed()
        );
    });
});
