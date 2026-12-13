const LOCALE = "id-ID";

/** "1 Nov 2026, 09.30" — for timestamps from the API (RFC 3339, UTC). */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(iso),
  );
}

/** "1 Nov 2026" — for dates from the API. */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, { dateStyle: "medium" }).format(new Date(iso));
}

/** "Rp 22.000" — whole rupiah, as stored by the API. */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat(LOCALE, {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/\s/g, " ");
}
