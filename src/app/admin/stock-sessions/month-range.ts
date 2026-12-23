export interface DateRange {
  date_from?: string;
  date_to?: string;
}

/** Converts an HTML month input value ("YYYY-MM") into inclusive YYYY-MM-DD bounds. */
export function monthRange(month: string): DateRange {
  const match = /^(\d{4})-(\d{2})$/.exec(month.trim());
  if (!match) return {};
  const year = Number(match[1]);
  const mon = Number(match[2]);
  if (mon < 1 || mon > 12) return {};
  const lastDay = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const mm = String(mon).padStart(2, "0");
  const dd = String(lastDay).padStart(2, "0");
  return {
    date_from: `${year}-${mm}-01`,
    date_to: `${year}-${mm}-${dd}`,
  };
}
