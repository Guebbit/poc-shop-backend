/**
 * @module
 * The cross-border digital sales an EU-wide threshold counts. A sale counts when it carries digital
 * content (a line that ships nothing) to a consumer (no buyer VAT number) in another EU member state
 * than the seller's. Goods never count: they ship inside the shop's own country by default, and a
 * sale shipped inside Italy is domestic whatever the billing country.
 *
 * `invoicing/cases/distance-sales.cases.yaml` pins this rule for both backends.
 */

/** What the rule reads of one line of a document. */
export interface DigitalLineFacts {
    /** Absent counts as shipped: the product schema's own default. */
    requiresShipping?: boolean | undefined;
    /** The buyer's billing country; absent when the document has no buyer block. */
    buyerCountry?: string | undefined;
    /** Whether the buyer gave a VAT number (a business). */
    buyerHasVatNumber: boolean;
    sellerCountry: string;
}

/**
 * Whether a line counts toward the EU-wide threshold.
 *
 * @param facts - the line and its document's buyer
 * @param euMembers - the EU member states' ISO-3166 codes
 */
export const countsTowardDigitalThreshold = (
    facts: DigitalLineFacts,
    euMembers: readonly string[]
): boolean =>
    facts.requiresShipping === false &&
    !facts.buyerHasVatNumber &&
    facts.buyerCountry !== undefined &&
    facts.buyerCountry !== facts.sellerCountry &&
    euMembers.includes(facts.buyerCountry);
