/**
 * @module
 * The copy of every document this module renders, resolved into finished strings — same rule as
 * `@modules/orders/emails`: the language is an argument, the output is finished text, and the EJS
 * template queued behind it only interpolates. Named `emails.ts` to match that module's own
 * convention for "this file builds a document's copy", even though nothing here is mailed — the
 * PDF is downloaded, never sent.
 */

import type { TFunction } from 'i18next';
import { translator } from '@infrastructure/i18n';
import {
    addMoney,
    minorUnitExponent,
    toDecimalString,
    toMinorUnits
} from '@domain-primitives/money';
import { addressLine } from '@modules/shop';
import type { EInvoicingDocument } from './providers';
import type { InvoiceLine } from './model';
import { lineFiguresOf } from './services/line-figures';

/**
 * EN 16931's VAT category codes — `S`tandard, `Z`ero-rated goods, `E`xempt from tax. This
 * boilerplate never prints the others (reverse charge, export, out-of-scope, …), which is why
 * {@link taxCategoryCode} only ever returns one of these three.
 */
export type TaxCategoryCode = 'S' | 'Z' | 'E';

/**
 * The EN 16931 category code one invoice line prints: the category the order froze (`S`, `Z`, `E`).
 * A line with a rate above zero is `S` whatever it says; one with no category is `S`.
 *
 * @see docs/modules/invoicing.md#vat-category-codes
 * @param taxRate - the line's frozen decimal VAT rate
 * @param vatCategory - the line's frozen category; absent means `S`
 */
export const taxCategoryCode = (
    taxRate: number,
    vatCategory: InvoiceLine['vatCategory']
): TaxCategoryCode => (taxRate === 0 ? (vatCategory ?? 'S') : 'S');

/** One row of the VAT table — a line's own figures, already formatted for interpolation. */
export interface DocumentVatRow {
    description: string;
    quantity: number;
    unitPrice: string;
    netAmount: string;
    taxRateLabel: string;
    /** EN 16931's one-letter category code — see {@link taxCategoryCode}. */
    categoryCode: TaxCategoryCode;
    taxAmount: string;
    grossAmount: string;
    /** On an exempt line: why, with its Natura code and legal reference (BR-E-10). */
    exemptionNote?: string;
}

/** One row of a rate-grouped table — the shipping breakdown or the per-rate summary. */
export interface DocumentTaxSummaryRow {
    description: string;
    netAmount: string;
    taxRateLabel: string;
    taxAmount: string;
    grossAmount: string;
    /** On an exempt row: why, with its Natura code and legal reference. */
    exemptionNote?: string;
}

/** The document's VAT table, its totals, and the seller's own legal identity — see `buildVatBlock`. */
export interface DocumentVatBlock {
    columns: {
        description: string;
        quantity: string;
        unitPrice: string;
        net: string;
        rate: string;
        /**
         * Header for {@link DocumentVatRow.categoryCode} — the per-LINE table only; the
         *  rate-grouped summary tables stay grouped by rate alone.
         */
        category: string;
        tax: string;
        gross: string;
    };
    rows: DocumentVatRow[];
    shipping?: { title: string; rows: DocumentTaxSummaryRow[] };
    summaryTitle: string;
    summaryRows: DocumentTaxSummaryRow[];
    netTotalLabel: string;
    netTotal: string;
    taxTotalLabel: string;
    taxTotal: string;
    grandTotalLabel: string;
    grandTotal: string;
    supplier: {
        legalName: string;
        vatNumberLine: string;
        address: string;
    };
}

/** The number, issue date and order number every document prints under its title, with their captions. */
const buildMeta = (locale: string, t: TFunction, document: EInvoicingDocument) => ({
    numberCaption: t('invoicing.document.caption-number'),
    number: document.number,
    issuedCaption: t('invoicing.document.caption-issued'),
    issued: new Intl.DateTimeFormat(locale, {
        dateStyle: 'long',
        timeZone: document.timezone
    }).format(document.issuedAt),
    orderCaption: t('invoicing.document.caption-order'),
    order: document.orderNumber
});

/** The frozen billing address block, or `undefined` for a digital-only / pre-address-book order. */
const buildBilling = (t: TFunction, document: EInvoicingDocument) => {
    const address = document.billingAddress;
    if (!address) return undefined;
    return {
        fullName: address.fullName,
        lines: [address.street, `${address.zip} ${address.city}`, address.country],
        // Art. 226(4): a business buyer's VAT number is printed with its name and address.
        vatNumberLine: address.vatNumber
            ? t('invoicing.document.buyer-vat-number', { number: address.vatNumber })
            : undefined,
        taxCodeLine: address.taxCode
            ? t('invoicing.document.buyer-tax-code', { code: address.taxCode })
            : undefined
    };
};

/**
 * Builds the document's VAT table and the seller's own legal identity, with the rate totals frozen
 * at issue: every
 * rate figure was already reconciled by `orders/domain/tax.ts#orderTaxBreakdown` at issue time and
 * frozen onto the document — this only formats what is already there.
 * @param locale - the document's language, for `Intl.NumberFormat` — every
 *   amount below goes through it, in the document's OWN frozen currency
 */
const buildVatBlock = (
    locale: string,
    t: TFunction,
    document: EInvoicingDocument
): DocumentVatBlock => {
    /**
     * One instance, reused for every amount — a real allocation, not worth paying once per cell.
     * https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat
     * Places come from the pinned ISO 4217 table, as in `formatMoney`, never the runtime's CLDR data.
     */
    const digits = minorUnitExponent(document.currency);
    const money = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: document.currency,
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
    });
    // A decimal rate (`0.055`) as the document prints it (`"5.5%"`).
    const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 });

    /**
     * Art. 226(8): the unit price printed is EXCLUSIVE of VAT. The frozen `unitPrice` is gross, so
     * it is divided back out, and shown with two places beyond the currency's own — a net unit
     * price is rarely a whole minor unit (19.90 at 22% is 16.3115), and BT-146 allows any precision.
     */
    const unitNetMoney = new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: document.currency,
        minimumFractionDigits: digits,
        maximumFractionDigits: digits + 2
    });

    // BR-CO-17: each row's VAT was rounded ONCE, on the row's whole taxable total, and frozen in
    // `taxSummary`; a line's own share is worked out in `./services/line-figures.ts`.
    const { currency } = document;
    const perLine = lineFiguresOf(document);

    /** The reason an exempt line prints: its wording, its Natura code and its legal reference. */
    const noteOf = (line: InvoiceLine): string | undefined =>
        line.vatCategory === 'E' && line.exemptionText !== undefined
            ? t('invoicing.document.vat.exemption-note', {
                  text: line.exemptionText,
                  natura: line.naturaCode ?? '',
                  reference: line.legalReference ?? ''
              })
            : undefined;

    const rows: DocumentVatRow[] = document.lines.map((line, index) => ({
        description: line.title,
        quantity: line.quantity,
        unitPrice: unitNetMoney.format(Number(line.unitPrice) / (1 + line.taxRate)),
        netAmount: money.format(Number(perLine[index].netAmount)),
        taxRateLabel: percent.format(line.taxRate),
        categoryCode: taxCategoryCode(line.taxRate, line.vatCategory),
        taxAmount: money.format(Number(perLine[index].taxAmount)),
        grossAmount: money.format(Number(perLine[index].grossAmount)),
        ...(noteOf(line) === undefined ? {} : { exemptionNote: noteOf(line) })
    }));

    const summaryRowOf = (
        row: { rate: number; netAmount: string; taxAmount: string; grossAmount: string },
        description: string,
        exemptionNote?: string
    ): DocumentTaxSummaryRow => ({
        description,
        ...(exemptionNote === undefined ? {} : { exemptionNote }),
        netAmount: money.format(Number(row.netAmount)),
        taxRateLabel: percent.format(row.rate),
        taxAmount: money.format(Number(row.taxAmount)),
        grossAmount: money.format(Number(row.grossAmount))
    });

    const {
        seller,
        shippingByRate,
        taxSummary,
        netTotal,
        shippingNetAmount,
        taxTotal,
        grandTotal
    } = document;
    return {
        columns: {
            description: t('invoicing.document.vat.column-description'),
            quantity: t('invoicing.document.vat.column-quantity'),
            unitPrice: t('invoicing.document.vat.column-unit-price'),
            net: t('invoicing.document.vat.column-net'),
            rate: t('invoicing.document.vat.column-rate'),
            category: t('invoicing.document.vat.column-category'),
            tax: t('invoicing.document.vat.column-tax'),
            gross: t('invoicing.document.vat.column-gross')
        },
        rows,
        shipping:
            shippingByRate.length === 0
                ? undefined
                : {
                      title: t('invoicing.document.vat.shipping-title'),
                      rows: shippingByRate.map((row) =>
                          summaryRowOf(
                              row,
                              t('invoicing.document.vat.shipping-row', {
                                  rate: percent.format(row.rate)
                              })
                          )
                      )
                  },
        summaryTitle: t('invoicing.document.vat.summary-title'),
        summaryRows: taxSummary.map((row) => {
            const line = document.lines.find(
                (candidate) =>
                    (candidate.vatCategory ?? 'S') === row.category &&
                    candidate.taxRate === row.rate
            );
            return summaryRowOf(
                row,
                t(`invoicing.document.vat.summary-row-${row.category.toLowerCase()}`, {
                    rate: percent.format(row.rate)
                }),
                line === undefined ? undefined : noteOf(line)
            );
        }),
        netTotalLabel: t('invoicing.document.vat.net-total'),
        // The taxable amount: the goods and the shipping, summed over every row.
        netTotal: money.format(
            Number(
                toDecimalString(
                    addMoney(
                        toMinorUnits(netTotal, currency),
                        toMinorUnits(shippingNetAmount, currency)
                    ),
                    currency
                )
            )
        ),
        taxTotalLabel: t('invoicing.document.vat.tax-total'),
        taxTotal: money.format(Number(taxTotal)),
        grandTotalLabel: t('invoicing.document.vat.grand-total'),
        grandTotal: money.format(Number(grandTotal)),
        supplier: {
            legalName: seller.legalName,
            vatNumberLine: seller.vatNumber
                ? t('invoicing.document.vat.vat-number', { number: seller.vatNumber })
                : t('invoicing.document.vat.vat-number-missing'),
            address: addressLine(seller)
        }
    };
};

/** The title key and meta-title key of a document kind, in the locale files. */
const TITLE_KEYS = {
    invoice: { title: 'title', meta: 'meta-title' },
    creditNote: { title: 'credit-note-title', meta: 'credit-note-meta-title' },
    saleRecord: { title: 'sale-record-title', meta: 'sale-record-meta-title' },
    creditRecord: { title: 'credit-record-title', meta: 'credit-record-meta-title' },
    debitNote: { title: 'debit-note-title', meta: 'debit-note-meta-title' },
    debitRecord: { title: 'debit-record-title', meta: 'debit-record-meta-title' }
} as const;

/**
 * The line printed in the footer of every page, so a loose sheet still names who issued it and
 * which document it is. Printed by the browser's page footer, not by the template (see
 * `providers/pdf.ts`), hence its own builder.
 * @param locale - the document's own frozen language
 * @param document - every frozen field the provider was handed
 * @returns seller, VAT number and document number, joined with a middle dot
 */
export const buildDocumentFooter = (locale: string, document: EInvoicingDocument): string => {
    const t = translator(locale);
    return [
        document.seller.legalName,
        document.seller.vatNumber
            ? t('invoicing.document.vat.vat-number', { number: document.seller.vatNumber })
            : t('invoicing.document.vat.vat-number-missing'),
        `${t(`invoicing.document.${TITLE_KEYS[document.kind].title}`)} ${document.number}`
    ].join(' · ');
};

/**
 * The notices printed under the title: what this document is not, and what the shop's settings say
 * every document carries.
 *
 * @param t - the document's translator
 * @param document - every frozen field the provider was handed
 */
const buildNotices = (t: TFunction, document: EInvoicingDocument): string[] => {
    if (document.kind === 'saleRecord') return [t('invoicing.document.sale-record-notice')];
    if (document.kind === 'creditRecord')
        return [
            t('invoicing.document.credit-record-notice'),
            ...(document.reversalOf?.returnCode === undefined
                ? []
                : [t('invoicing.document.return-code', { code: document.reversalOf.returnCode })])
        ];
    if (document.kind === 'debitNote' && document.debitOf)
        return [
            t('invoicing.document.debit-note-notice', {
                creditNote: document.debitOf.creditNoteNumber,
                invoice: document.debitOf.invoiceNumber
            }),
            ...(document.pdfNotice === undefined ? [] : [document.pdfNotice])
        ];
    if (document.kind === 'debitRecord')
        return [
            t('invoicing.document.debit-record-notice'),
            ...(document.debitOf === undefined
                ? []
                : [
                      t('invoicing.document.debit-record-cancels', {
                          creditRecord: document.debitOf.creditNoteNumber,
                          saleRecord: document.debitOf.invoiceNumber
                      })
                  ]),
            ...(document.debitOf?.returnCode === undefined
                ? []
                : [t('invoicing.document.return-code', { code: document.debitOf.returnCode })])
        ];
    return document.pdfNotice === undefined ? [] : [document.pdfNotice];
};

/**
 * The lines printed under the totals once the network accepted the document: the copy-of-the-e-invoice
 * line and, on a document with a frozen stamp, the stamp line. Never on a document the network
 * has not accepted, nor on a sale, credit or debit record.
 *
 * @param t - the document's translator
 * @param document - every frozen field the provider was handed
 */
const buildAcceptedLines = (t: TFunction, document: EInvoicingDocument): string[] =>
    document.transmission?.status === 'accepted'
        ? [
              t('invoicing.document.einvoice-copy-line'),
              ...(document.stampDuty
                  ? [t('invoicing.document.stamp-line', { amount: document.stampDuty.amount })]
                  : [])
          ]
        : [];

/**
 * Render context for an invoice, credit-note or debit-note PDF — the same shape each time, since a
 * credit or debit note, full or partial, is the invoice's own shape over fewer or smaller lines
 * rather than a differently-structured document.
 * @param locale - the document's own frozen language
 * @param document - every frozen field the provider was handed
 * @returns the EJS render context `templates/invoicing.document.ejs` interpolates
 */
export const buildDocumentView = (
    locale: string,
    document: EInvoicingDocument
): Record<string, unknown> => {
    const t = translator(locale);
    const keys = TITLE_KEYS[document.kind];
    const isCredit = document.kind === 'creditNote' || document.kind === 'creditRecord';

    return {
        locale,
        pageMetaTitle: t(`invoicing.document.${keys.meta}`, { number: document.number }),
        title:
            document.kind === 'invoice' && document.pdfTitle !== undefined
                ? document.pdfTitle
                : t(`invoicing.document.${keys.title}`),
        reversalNotice:
            isCredit && document.reversalOf
                ? t(
                      document.reversalOf.reason === 'correction'
                          ? 'invoicing.document.reversal-notice-correction'
                          : 'invoicing.document.reversal-notice',
                      { number: document.reversalOf.number }
                  )
                : undefined,
        notices: buildNotices(t, document),
        acceptedLines: buildAcceptedLines(t, document),
        meta: buildMeta(locale, t, document),
        parties: {
            sellerCaption: t('invoicing.document.caption-seller'),
            buyerCaption: t('invoicing.document.caption-billed-to')
        },
        billing: buildBilling(t, document),
        buyerErasedNotice:
            document.buyerErasedAt && !document.billingAddress
                ? t('invoicing.document.buyer-erased')
                : undefined,
        vat: buildVatBlock(locale, t, document)
    };
};
