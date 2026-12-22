/**
 * @module
 * The last day a goodwill refund still carries its VAT back: the day the money was received plus
 * the country's window in months. A refund past it is allowed, with a warning; the window is the
 * country's data (`tax-rules`), never a constant here.
 */

/**
 * A shop day moved forward by whole calendar months, the day kept where the month has it and
 * clamped to the month's last day where it does not (31 January + 1 month is 28 or 29 February).
 *
 * @param day - a shop day, `YYYY-MM-DD`
 * @param months - how many months later
 * @returns the later day, `YYYY-MM-DD`
 */
export const addMonthsToDay = (day: string, months: number): string => {
    const [year, month, date] = day.split('-').map(Number);
    const target = new Date(Date.UTC(year, month - 1 + months, 1));
    const lastDay = new Date(
        Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
    ).getUTCDate();
    target.setUTCDate(Math.min(date, lastDay));
    return target.toISOString().slice(0, 10);
};
