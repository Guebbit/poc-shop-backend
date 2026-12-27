/**
 * @module
 * What every fiscal document freezes beside its lines, written once for the four ways a document
 * is issued (an invoice, a credit note, a debit note, a reissued invoice, a line-category fix): the stamp duty, the
 * cross-border digital sale it counts as, its delivery state, and the warnings staff are told of
 * in the same transaction (a stamp that never went through SdI, digital sales near the stop mark).
 *
 * @see docs/modules/invoicing.md#issuing-a-document
 */

import type { ClientSession } from 'mongoose';
import {
    addMoney,
    apportion,
    NO_MONEY,
    subtractMoney,
    toDecimalString,
    toMinorUnits
} from '@domain-primitives/money';
import { startOfDayInZone, yearInZone } from '@domain-primitives/time';
import { enqueueOutboxEvent } from '@kernel/outbox';
import { shopCountry, shopCurrency, shopTimezone } from '@modules/shop';
import { taxRulesService, vatRules } from '@modules/tax-rules';
import { countsTowardDigitalThreshold, stampOf } from '../domain';
import { INVOICING_DIGITAL_CROSS_BORDER_NEAR_PAUSE, INVOICING_STAMP_OUTSIDE_SDI } from '../events';
import type {
    CreditKind,
    DebitKind,
    FrozenTaxDocument,
    InvoiceLine,
    InvoiceParty,
    Transmission
} from '../model';
import { resolveEInvoicingProvider } from '../providers';
import { invoicingRepository } from '../repository';
import { lineFiguresOf } from './line-figures';

/** The country whose agency the stamp is paid to, and whose network (SdI) delivers the e-invoice. */
const SDI_COUNTRY = 'IT';

/** The share of the stop mark at which staff are told sales are close to the pause. */
const NEAR_PAUSE_PERCENT = 90;

/**
 * The stamp a document freezes, by the country's rule on the document's own day.
 *
 * @param lines - the document's lines
 * @param issuedAt - the document's date
 * @param currency - the document's currency
 */
export const frozenStamp = (
    lines: readonly InvoiceLine[],
    issuedAt: Date,
    currency: string
): Promise<{ amount: string } | undefined> =>
    taxRulesService.countryRulesAt(issuedAt).then((rules) => stampOf(lines, rules.stamp, currency));

/**
 * The delivery state a fresh fiscal document starts in: pending under a provider that sends, never
 * sent under one that does not.
 */
export const initialTransmission = (): Transmission => ({
    status: resolveEInvoicingProvider().sendsThroughSdi ? 'pending' : 'not_sent',
    attempts: 0
});

/**
 * Tell staff a stamped document did not go through SdI: written when the document carries a stamp,
 * its buyer is outside Italy and the configured provider does not deliver to SdI. One rule for every
 * stamped document (invoice, credit note, debit note, reissued invoice). Staff settle the stamp another way.
 *
 * @param document - what was issued
 * @param buyerCountry - the buyer's billing country, `undefined` when the document has no buyer block
 * @param session - the issuing transaction
 */
export const announceStampOutsideSdi = (
    document: {
        orderId: string;
        id: string;
        number: string;
        kind: 'invoice' | 'credit_note' | 'debit_note';
        stampDuty?: { amount: string } | undefined;
    },
    buyerCountry: string | undefined,
    session: ClientSession
): Promise<void> =>
    document.stampDuty &&
    buyerCountry !== undefined &&
    buyerCountry !== SDI_COUNTRY &&
    !resolveEInvoicingProvider().sendsThroughSdi
        ? enqueueOutboxEvent(
              INVOICING_STAMP_OUTSIDE_SDI,
              {
                  orderId: document.orderId,
                  documentId: document.id,
                  number: document.number,
                  documentKind: document.kind
              },
              document.orderId,
              session
          ).then(() => undefined)
        : Promise.resolve();

/**
 * The digital sale a new invoice counts as toward the EU-wide threshold, or none. Frozen at issue
 * because the buyer block is encrypted and cannot be queried afterwards.
 *
 * @param document - the document's lines, rate rows and currency
 * @param buyer - the buyer block, in plaintext, `undefined` when the order has none
 */
export const digitalSaleOf = (
    document: Pick<FrozenTaxDocument, 'lines' | 'taxSummary' | 'shippingByRate'> & {
        currency: string;
    },
    buyer: InvoiceParty | undefined
): { country: string; net: string } | undefined => {
    if (!buyer) return undefined;
    const sellerCountry = shopCountry();
    const countingLines = document.lines.map((line) =>
        countsTowardDigitalThreshold(
            {
                requiresShipping: line.requiresShipping,
                buyerCountry: buyer.country,
                buyerHasVatNumber: buyer.vatNumber !== undefined,
                sellerCountry
            },
            vatRules.euMembers
        )
    );
    if (!countingLines.some(Boolean)) return undefined;
    const figures = lineFiguresOf(document);
    const net = addMoney(
        NO_MONEY,
        ...figures.flatMap((figure, index) =>
            countingLines[index] ? [toMinorUnits(figure.netAmount, document.currency)] : []
        )
    );
    return { country: buyer.country, net: toDecimalString(net, document.currency) };
};

/**
 * The part of an invoice's digital sale a credit document takes back: the invoice's share by the
 * credit's gross over the invoice's gross.
 *
 * @param invoice - the invoice (or sale record) the credit reverses
 * @param creditGross - the credit document's gross total, a decimal
 */
export const creditedDigitalSale = (
    invoice: Pick<FrozenTaxDocument, 'digitalSale' | 'grandTotal' | 'currency'>,
    creditGross: string
): { country: string; net: string } | undefined => {
    if (!invoice.digitalSale) return undefined;
    const { currency } = invoice;
    const total = toMinorUnits(invoice.grandTotal, currency);
    const credit = toMinorUnits(creditGross, currency);
    const [share] = apportion(toMinorUnits(invoice.digitalSale.net, currency), [
        credit,
        subtractMoney(total, credit)
    ]);
    return { country: invoice.digitalSale.country, net: toDecimalString(share, currency) };
};

/** Net cross-border digital sales of two shop-calendar years, in the shop's currency. */
export interface DigitalSalesCount {
    thisYear: string;
    lastYear: string;
}

/**
 * The year's net of what counts toward the EU-wide threshold: documents issued in it, less what
 * credit documents took back, per the shop's calendar. Goods never count (`../domain/digital.ts`).
 *
 * @param year - the shop-calendar year
 */
const countOfYear = (year: number): Promise<string> => {
    const window = {
        from: startOfDayInZone(`${String(year)}-01-01`, shopTimezone()),
        to: startOfDayInZone(`${String(year + 1)}-01-01`, shopTimezone())
    };
    const currency = shopCurrency();
    return invoicingRepository
        .sumDigitalSales(window)
        .then(({ issued, debited, credited }) =>
            toDecimalString(
                subtractMoney(
                    addMoney(toMinorUnits(issued, currency), toMinorUnits(debited, currency)),
                    toMinorUnits(credited, currency)
                ),
                currency
            )
        );
};

/**
 * This year's and last year's cross-border digital sales, returned apart: each is tested against its
 * own limit (last year against the EU-wide threshold, this year against the shop's stop mark).
 *
 * @param at - when "this year" is read, default now
 */
export const digitalSalesCount = (at: Date = new Date()): Promise<DigitalSalesCount> => {
    const year = yearInZone(at, shopTimezone());
    return Promise.all([countOfYear(year), countOfYear(year - 1)]).then(([thisYear, lastYear]) => ({
        thisYear,
        lastYear
    }));
};

/**
 * Write the near-pause warning when a document that counts takes this year's count to the stop mark's
 * 90 percent or past it. "At or past at issue", not "first passes", so a stop mark lowered in the
 * settings still warns. The open to-do's dedupe stops repeats.
 *
 * @param orderId - the order the document is for
 * @param issuedAt - the document's date, whose year is counted
 * @param digitalSale - what the document counts as; none means nothing to warn about
 * @param stopMark - the settings' stop mark, a decimal; none means no limit is set
 * @param session - the issuing transaction
 */
export const announceNearPause = (
    orderId: string,
    issuedAt: Date,
    digitalSale: { net: string } | undefined,
    stopMark: string | undefined,
    session: ClientSession
): Promise<void> => {
    if (!digitalSale || stopMark === undefined) return Promise.resolve();
    const currency = shopCurrency();
    return digitalSalesCount(issuedAt).then(({ thisYear }) => {
        const count = addMoney(
            toMinorUnits(thisYear, currency),
            toMinorUnits(digitalSale.net, currency)
        );
        if (count * 100 < toMinorUnits(stopMark, currency) * NEAR_PAUSE_PERCENT) return undefined;
        return enqueueOutboxEvent(
            INVOICING_DIGITAL_CROSS_BORDER_NEAR_PAUSE,
            {
                orderId,
                year: yearInZone(issuedAt, shopTimezone()),
                count: toDecimalString(count, currency),
                stopMark: toDecimalString(toMinorUnits(stopMark, currency), currency),
                currency
            },
            orderId,
            session
        ).then(() => undefined);
    });
};

/**
 * What a credit-side document freezes beside its lines: for a fiscal credit note its stamp (by its
 * own VAT-free lines), its delivery state, and the part of the invoice's digital sale it takes back.
 * A credit record has none of these.
 *
 * @param invoice - the invoice or sale record being reversed
 * @param figures - the credit document's lines and gross total
 * @param kind - what the credit document is
 * @param issuedAt - the credit document's date
 */
export const creditTerms = (
    invoice: Pick<FrozenTaxDocument, 'digitalSale' | 'grandTotal' | 'currency'>,
    figures: Pick<FrozenTaxDocument, 'lines' | 'grandTotal'>,
    kind: CreditKind,
    issuedAt: Date
): Promise<Pick<FrozenTaxDocument, 'stampDuty' | 'digitalSale' | 'transmission'>> => {
    const digitalSale = creditedDigitalSale(invoice, figures.grandTotal);
    if (kind === 'credit_record') return Promise.resolve(digitalSale ? { digitalSale } : {});
    return frozenStamp(figures.lines, issuedAt, invoice.currency).then((stampDuty) => ({
        ...(stampDuty ? { stampDuty } : {}),
        ...(digitalSale ? { digitalSale } : {}),
        transmission: initialTransmission()
    }));
};

/**
 * What a debit-side document freezes beside its lines: for a fiscal debit note its own stamp, its
 * delivery state, and the digital sale of the credit note it cancels, given back whole. A debit
 * record has only the digital sale.
 *
 * @param note - the credit note being cancelled, whose figures the debit document mirrors
 * @param kind - what the debit document is
 * @param issuedAt - the debit document's date
 */
export const debitTerms = (
    note: Pick<FrozenTaxDocument, 'lines' | 'digitalSale' | 'currency'>,
    kind: DebitKind,
    issuedAt: Date
): Promise<Pick<FrozenTaxDocument, 'stampDuty' | 'digitalSale' | 'transmission'>> => {
    const digitalSale = note.digitalSale ? { digitalSale: note.digitalSale } : {};
    if (kind === 'debit_record') return Promise.resolve(digitalSale);
    return frozenStamp(note.lines, issuedAt, note.currency).then((stampDuty) => ({
        ...(stampDuty ? { stampDuty } : {}),
        ...digitalSale,
        transmission: initialTransmission()
    }));
};
