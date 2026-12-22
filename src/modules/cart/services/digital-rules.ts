/**
 * @module
 * What checkout refuses for digital content sold across an EU border to a consumer: a billing
 * country outside the EU, and the pause when this year's cross-border digital sales would pass the
 * shop's stop mark or last year's went over the EU-wide threshold. The counting rule is
 * `invoicing`'s (`countsTowardDigitalThreshold`); this only asks it about the basket.
 *
 * A refused pause leaves no order, so no outbox row can join it: the event is in-process, re-sent by
 * every refusal, and the to-do it opens is only touched again.
 *
 * @see docs/modules/cart-checkout.md#digital-sales-across-a-border
 */

import { ERROR_CODES } from '@api/error-codes';
import {
    addMoney,
    NO_MONEY,
    scaleMoney,
    scaleMoneyByRate,
    subtractMoney,
    toMinorUnits,
    type Money
} from '@domain-primitives/money';
import { yearInZone } from '@domain-primitives/time';
import { generateReject, type ResponseReject } from '@infrastructure/http/response';
import { t } from '@infrastructure/i18n';
import { emitDomainEvent } from '@kernel/events';
import type { AddressItem } from '@modules/addresses';
import { countsTowardDigitalThreshold, invoicingService } from '@modules/invoicing';
import { shopCountry, shopCurrency, shopTimezone } from '@modules/shop';
import { isEuMember, taxRulesService, vatRules } from '@modules/tax-rules';
import { CART_DIGITAL_CROSS_BORDER_PAUSED } from '../events';
import type { JoinedCartLine } from './view';

/**
 * The net of the basket's digital lines: each line's gross, less the VAT its class charges today.
 *
 * @param lines - the basket's digital lines
 */
const digitalNet = (lines: readonly JoinedCartLine[]): Promise<Money> =>
    Promise.all(
        lines.map((line) =>
            line.product.taxClass
                ? taxRulesService.rateFor(line.product.taxClass, new Date())
                : Promise.resolve(0)
        )
    ).then((rates) =>
        addMoney(
            NO_MONEY,
            ...lines.map((line, index) => {
                const gross = scaleMoney(
                    toMinorUnits(line.product.price, shopCurrency()),
                    line.quantity
                );
                const rate = rates[index] ?? 0;
                return subtractMoney(gross, scaleMoneyByRate(gross, rate / (1 + rate)));
            })
        )
    );

/**
 * The refusal for digital lines sold to this billing address, or `undefined` when they may be.
 *
 * @param joined - the basket's lines
 * @param billing - the book entry the order is invoiced to
 * @returns a 422 for a country outside the EU, a 409 for the pause, or nothing
 */
export const refuseDigitalSale = (
    joined: readonly JoinedCartLine[],
    billing: AddressItem
): Promise<ResponseReject | undefined> => {
    const digital = joined.filter((line) => line.product.requiresShipping === false);
    if (digital.length === 0) return Promise.resolve(undefined);

    if (!isEuMember(billing.country))
        return Promise.resolve(
            generateReject(422, [
                {
                    code: ERROR_CODES.CART_DIGITAL_COUNTRY_NOT_SUPPORTED,
                    message: t('cart.digital-country-not-supported')
                }
            ])
        );

    const counts = countsTowardDigitalThreshold(
        {
            requiresShipping: false,
            buyerCountry: billing.country,
            buyerHasVatNumber: billing.vatNumber !== undefined,
            sellerCountry: shopCountry()
        },
        vatRules.euMembers
    );
    if (!counts) return Promise.resolve(undefined);

    const currency = shopCurrency();
    return Promise.all([
        invoicingService.digitalSalesCount(),
        invoicingService.currentSetting(),
        digitalNet(digital)
    ]).then(([count, setting, basket]) => {
        const year = yearInZone(new Date(), shopTimezone());
        const paused = (reason: 'last_year_over_threshold' | 'stop_mark') =>
            emitDomainEvent(CART_DIGITAL_CROSS_BORDER_PAUSED, { year, reason }).then(() =>
                generateReject(409, [
                    {
                        code: ERROR_CODES.CART_DIGITAL_CROSS_BORDER_PAUSED,
                        message: t('cart.digital-cross-border-paused')
                    }
                ])
            );
        if (toMinorUnits(count.lastYear, currency) > vatRules.euThresholdMinor)
            return paused('last_year_over_threshold');
        if (
            setting &&
            addMoney(toMinorUnits(count.thisYear, currency), basket) >
                toMinorUnits(setting.stopMark, currency)
        )
            return paused('stop_mark');
        return undefined;
    });
};
