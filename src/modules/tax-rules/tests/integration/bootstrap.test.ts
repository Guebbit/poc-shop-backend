/**
 * @module
 * `tax-rules:bootstrap`: writes the shop country's starting values, each kind only while that kind
 * has no entry at all, as the system actor. A second run adds nothing, and a kind the staff has
 * already started is left to them.
 */

import { setupTestDb } from '@tests/setup-test-db';
import { observePort } from '@tests/ports';
import * as auditPort from '@infrastructure/observability/audit';
import { vatRules } from '../../vat.generated';
import { defaultsFor } from '../../defaults';
import { taxRulesAuditActions } from '../../audit';
import {
    countrySettingRepository,
    exemptionReasonRepository,
    taxRateRepository
} from '../../repository';
import { taxRulesService } from '../../services';
import { addRate } from '../factories';

jest.mock('@infrastructure/observability/audit', () =>
    jest.requireActual<typeof import('@tests/ports')>('@tests/ports').auditPortMock()
);

setupTestDb();
afterEach(() => jest.clearAllMocks());

/** How many entries each kind holds. */
const counts = () =>
    Promise.all([
        taxRateRepository.search({}, {}),
        exemptionReasonRepository.search({}, {}),
        countrySettingRepository.search({}, {})
    ]).then(([rates, exemptionReasons, countrySettings]) => ({
        rates: rates.meta.totalItems,
        exemptionReasons: exemptionReasons.meta.totalItems,
        countrySettings: countrySettings.meta.totalItems
    }));

describe('bootstrap', () => {
    it('writes every kind of the shop country’s defaults into an empty database', async () => {
        const defaults = defaultsFor('IT');

        const report = await taxRulesService.bootstrap('IT');

        expect(report.known).toBe(true);
        expect(await counts()).toEqual({
            rates: defaults?.rates.length,
            exemptionReasons: defaults?.exemptionReasons.length,
            countrySettings: defaults?.countrySettings.length
        });
    });

    it('starts every rated class, so a first order finds a rate for each', async () => {
        await taxRulesService.bootstrap('IT');

        const rates = await Promise.all(
            vatRules.ratedClasses.map((taxClass) => taxRulesService.rateFor(taxClass, new Date()))
        );

        expect(rates.every((rate) => rate !== undefined)).toBe(true);
    });

    it('credits every entry to the system and audits each one as the system actor', async () => {
        const auditSpy = observePort(auditPort.emitAuditEvent);

        await taxRulesService.bootstrap('IT');

        const rows = await taxRateRepository.search({}, {});
        expect(rows.items.every(({ createdBy }) => createdBy === 'system')).toBe(true);
        const created = auditSpy.mock.calls
            .map(([event]) => event as { action: string; actorRole: string })
            .filter(({ action }) =>
                [
                    taxRulesAuditActions.ADMIN_TAX_RATE_CREATED,
                    taxRulesAuditActions.ADMIN_EXEMPTION_REASON_CREATED,
                    taxRulesAuditActions.ADMIN_COUNTRY_SETTING_CREATED
                ].includes(action as never)
            );
        const total = Object.values(await counts()).reduce((sum, count) => sum + count, 0);
        expect(created).toHaveLength(total);
        expect(created.every(({ actorRole }) => actorRole === 'system')).toBe(true);
    });

    it('carries the defaults file’s goodwill window into the stored country setting', async () => {
        const window = defaultsFor('IT')?.countrySettings[0].goodwillVatWindow;
        expect(window).toBeDefined();

        await taxRulesService.bootstrap('IT');

        const rules = await taxRulesService.countryRulesAt(new Date());
        expect(rules.goodwillVatWindow).toEqual(window);
    });

    it('adds nothing when run a second time', async () => {
        await taxRulesService.bootstrap('IT');
        const first = await counts();

        const report = await taxRulesService.bootstrap('IT');

        expect(report.written).toEqual({ rates: 0, exemptionReasons: 0, countrySettings: 0 });
        expect(await counts()).toEqual(first);
    });

    it('leaves a kind the staff already started alone, and seeds the others', async () => {
        await addRate({ taxClass: 'standard', rate: 0.5 });

        const report = await taxRulesService.bootstrap('IT');

        expect(report.written.rates).toBe(0);
        expect(report.written.exemptionReasons).toBeGreaterThan(0);
        const awaited = await counts();
        expect(awaited.rates).toBe(1);
        expect(await taxRulesService.rateFor('standard', new Date())).toBe(0.5);
    });

    it('writes nothing for a country the file does not start', async () => {
        const report = await taxRulesService.bootstrap('ZZ');

        expect(report.known).toBe(false);
        expect(await counts()).toEqual({ rates: 0, exemptionReasons: 0, countrySettings: 0 });
    });
});
