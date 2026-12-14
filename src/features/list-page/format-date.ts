/** "Aug 30" / "30 Ağu": a short calendar date for card and row footers. */
export function formatShortDate(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
  }).format(toDate(isoDate));
}

/** The full date and time, for the `title` behind a short or relative time. */
export function formatFullDate(isoDate: string, locale: string): string {
  const hasTime = isoDate.includes("T");
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    ...(hasTime ? { timeStyle: "short" } : {}),
  }).format(toDate(isoDate));
}

// Date-only strings are local calendar days, not UTC midnight.
function toDate(isoDate: string): Date {
  return new Date(isoDate.includes("T") ? isoDate : `${isoDate}T00:00:00`);
}
