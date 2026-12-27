/**
 * @module
 * The money a document stands for, derived from an invoice: what a full credit note mirrors, what
 * a partial one carries, and what a correction cancels and reissues. The callers share it
 * (`issue-credit-note.ts`, `correct-invoice.ts`), so a cancelled invoice and its replacement can
 * never disagree on a cent.
 *
 * @see docs/modules/invoicing.md#correcting-the-buyer
 */

import { Types } from 'mongoose';
import type { OrderDocument as OrderDocumentRow } from '@types';
import {
    addMoney,
    NO_MONEY,
    scaleMoney,
    toDecimalString,
    toMinorUnits,
    type Money
} from '@domain-primitives/money';
import { taxBreakdownOfRows, type TaxRowInput } from '@modules/orders';
import { translator } from '@infrastructure/i18n';
import {
    keyOfRow,
    remainderParts,
    type Adjustment,
    type CreditableInvoice,
    type DocumentParts,
    type FrozenLine
} from '../domain';
import type { CreditNoteDocument, FrozenTaxDocument, InvoiceDocument, InvoiceLine } from '../model';

/** The figures one document freezes: its lines and every total, shipping included. */
export type DocumentFigures = Pick<
    FrozenTaxDocument,
    | 'lines'
    | 'shippingCost'
    | 'netTotal'
    | 'taxTotal'
    | 'shippingNetAmount'
    | 'shippingTaxAmount'
    | 'taxSummary'
    | 'shippingByRate'
    | 'grandTotal'
>;

/**
 * A stored line as the domain reads it: the product id as text.
 * @param line - the stored line
 */
const frozenLineOf = (line: InvoiceLine): FrozenLine => ({
    ...line,
    productId: line.productId === undefined ? undefined : String(line.productId)
});

/**
 * A stored document's lines as the domain reads them. Through `toObject()`: the lines of a hydrated
 * document are subdocuments, and spreading one copies none of its fields.
 * @param document - the stored invoice or credit document
 */
export const frozenLinesOf = (document: InvoiceDocument | CreditNoteDocument): FrozenLine[] =>
    document.toObject<{ lines: InvoiceLine[] }>().lines.map((line) => frozenLineOf(line));

/**
 * The products a credit note took back. Counted by `returnedUnits`, never `quantity`, which is 1 on a
 * cut line whatever came back.
 *
 * @param note - the credit note or credit record
 * @returns one entry per goods line, in line order; empty when it names no product
 */
export const goodsOf = (note: CreditNoteDocument): NonNullable<OrderDocumentRow['goods']> =>
    frozenLinesOf(note).flatMap(({ productId, title, returnedUnits }) =>
        productId === undefined || returnedUnits === undefined
            ? []
            : [{ productId, title, units: returnedUnits }]
    );

/**
 * A domain line as stored: the product id back to an `ObjectId`.
 * @param line - the line the domain built
 */
const storedLineOf = ({ productId, ...line }: FrozenLine): InvoiceLine => ({
    ...line,
    ...(productId === undefined ? {} : { productId: new Types.ObjectId(productId) })
});

/**
 * The invoice as the domain's credit arithmetic reads it: plain data, ids as strings.
 * @param invoice - the invoice being reversed
 */
export const creditableOf = (invoice: InvoiceDocument): CreditableInvoice => ({
    currency: invoice.currency,
    lines: frozenLinesOf(invoice),
    shippingByRate: invoice.shippingByRate,
    taxSummary: invoice.taxSummary
});

/**
 * A document's own figures, wholesale: a full credit note of an untouched invoice reverses exactly
 * these, a correction with nothing credited yet reissues exactly these, and a debit note cancels
 * a credit note with exactly these.
 * @param invoice - the invoice or credit note being mirrored
 */
export const mirrorOf = (invoice: InvoiceDocument | CreditNoteDocument): DocumentFigures => ({
    // Plain lines, not subdocuments: a caller may spread one to add a field.
    lines: invoice.toObject<{ lines: InvoiceLine[] }>().lines,
    ...(invoice.shippingCost === undefined ? {} : { shippingCost: invoice.shippingCost }),
    netTotal: invoice.netTotal,
    taxTotal: invoice.taxTotal,
    shippingNetAmount: invoice.shippingNetAmount,
    shippingTaxAmount: invoice.shippingTaxAmount,
    taxSummary: invoice.taxSummary,
    shippingByRate: invoice.shippingByRate,
    grandTotal: invoice.grandTotal
});

/**
 * The same figures with every goods line counting its units as taken back: what a full credit note
 * does, so the stats' "refunded units" see a refund made with no goods list.
 * @param figures - the figures of a full credit note
 */
export const countingUnitsReturned = (figures: DocumentFigures): DocumentFigures => ({
    ...figures,
    lines: figures.lines.map((line) =>
        line.productId === undefined ? line : { ...line, returnedUnits: line.quantity }
    )
});

/**
 * The figures of a document made of goods lines and delivery shares: one row per (category, rate),
 * its VAT extracted once from the row's whole taxable total, so the figures reconcile exactly
 * (BR-CO-17). A negative line (an adjustment) lowers its row.
 *
 * @param parts - the lines and the delivery they carry, apart
 * @param currency - the invoice's currency
 */
export const figuresOfParts = (parts: DocumentParts, currency: string): DocumentFigures => {
    const rows = new Map<string, TaxRowInput>();
    const rowOf = (category: TaxRowInput['category'], rate: number): TaxRowInput => {
        const key = keyOfRow(category, rate);
        const row = rows.get(key) ?? {
            category,
            rate,
            goodsGross: NO_MONEY,
            shippingGross: NO_MONEY
        };
        rows.set(key, row);
        return row;
    };
    for (const line of parts.lines) {
        const row = rowOf(line.vatCategory ?? 'S', line.taxRate);
        row.goodsGross = addMoney(
            row.goodsGross,
            scaleMoney(toMinorUnits(line.unitPrice, currency), line.quantity)
        );
    }
    for (const share of parts.shipping) {
        const row = rowOf(share.category, share.rate);
        row.shippingGross = addMoney(row.shippingGross, share.gross);
    }

    const gross: Money = addMoney(
        NO_MONEY,
        ...[...rows.values()].flatMap((row) => [row.goodsGross, row.shippingGross])
    );
    const shippingGross = addMoney(NO_MONEY, ...parts.shipping.map((share) => share.gross));
    return {
        lines: parts.lines.map((line) => storedLineOf(line)),
        ...(shippingGross > NO_MONEY
            ? { shippingCost: toDecimalString(shippingGross, currency) }
            : {}),
        ...taxBreakdownOfRows([...rows.values()], currency),
        grandTotal: toDecimalString(gross, currency)
    };
};

/**
 * An invoice's lines and delivery as parts: the invoice, taken apart again.
 * @param invoice - the invoice to take apart
 */
const partsOfInvoice = (invoice: InvoiceDocument): DocumentParts => ({
    lines: frozenLinesOf(invoice),
    shipping: invoice.shippingByRate.map((row) => ({
        category: row.category,
        rate: row.rate,
        gross: toMinorUnits(row.grossAmount, invoice.currency)
    }))
});

/** What a reissue is made of: its figures, the parts they derive from, and what its adjustment lines net. */
export interface ReissueFigures {
    figures: DocumentFigures;
    /** The same document as lines and delivery, so a line can be retagged before the figures are taken. */
    parts: DocumentParts;
    adjustments: Adjustment[];
}

/**
 * What an invoice still stands for once credit notes took part of it.
 *
 * No credit note: the invoice as it is. Otherwise its products with units left, copied frozen, the
 * delivery not yet taken back, and one adjustment line per VAT row that makes the row exact.
 *
 * @param invoice - the live invoice
 * @param notes - every credit note already issued against it
 * @returns the figures and the adjustments, or `undefined` once nothing is left to cancel or reissue
 */
export const remainderOf = (
    invoice: InvoiceDocument,
    notes: readonly CreditNoteDocument[]
): ReissueFigures | undefined => {
    if (notes.length === 0)
        return { figures: mirrorOf(invoice), parts: partsOfInvoice(invoice), adjustments: [] };

    const remainder = remainderParts(
        creditableOf(invoice),
        notes.map((note) => ({
            taxSummary: note.taxSummary,
            shippingByRate: note.shippingByRate,
            lines: frozenLinesOf(note)
        })),
        translator(invoice.locale)('invoicing.document.remainder-line', {
            invoice: invoice.number,
            creditNotes: notes.map((note) => note.number).join(', ')
        })
    );
    return remainder
        ? {
              figures: figuresOfParts(remainder, invoice.currency),
              parts: remainder,
              adjustments: remainder.adjustments
          }
        : undefined;
};
